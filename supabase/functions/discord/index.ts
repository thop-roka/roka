/**
 * Edge Function «discord»: η Ρόκα στο Discord.
 *
 * Δύο είδη αιτημάτων:
 * 1. Από το Discord (υπογεγραμμένα): εντολές /είμαι, /πρόβες και τα κουμπιά των προβών.
 * 2. Από τη βάση (pg_cron / triggers, με το μυστικό x-roka-cron): ειδοποιήσεις στο κανάλι.
 *
 * Ρυθμίσεις (Supabase → Edge Functions → Secrets): DISCORD_PUBLIC_KEY, DISCORD_BOT_TOKEN,
 * DISCORD_CHANNEL_ID (πρόβες), DISCORD_LETTUCE_CHANNEL_ID (μαρούλια), DISCORD_MINUTES_CHANNEL_ID (πρακτικά),
 * ROKA_CRON_SECRET, ROKA_SITE_URL. Δες docs/DISCORD.md.
 */
import * as data from './data.ts'
import {
  editMessage,
  EPHEMERAL,
  followUp,
  json,
  postFiles,
  postMessage,
  RESPONSE,
  sameSecret,
  verifyDiscord,
} from './discord.ts'
import {
  addDays,
  athensToday,
  dropText,
  lettuceMessage,
  minutesMessage,
  minutesPhotosMessage,
  missingText,
  parseAction,
  personalMessage,
  rehearsalMessage,
  type RehearsalView,
  weekStart,
  whoAmIMessage,
} from './render.ts'

const env = (name: string) => Deno.env.get(name) ?? ''
const SITE_URL = () => env('ROKA_SITE_URL') || 'https://thop-roka.github.io/roka/'
/** Σε ποιο κανάλι πάει κάθε ειδοποίηση. Χωρίς δικό του κανάλι: στο κανάλι των προβών. */
const CHANNEL = {
  rehearsals: () => env('DISCORD_CHANNEL_ID'),
  lettuces: () => env('DISCORD_LETTUCE_CHANNEL_ID') || env('DISCORD_CHANNEL_ID'),
  minutes: () => env('DISCORD_MINUTES_CHANNEL_ID') || env('DISCORD_CHANNEL_ID'),
}

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined
/** Δουλειά μετά την απάντηση (το Discord θέλει απάντηση σε 3″). */
function later(task: () => Promise<unknown>) {
  const run = new Promise((r) => setTimeout(r, 600)).then(task).catch((e) => console.error(e))
  if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(run)
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const body = await req.text()

  const cronSecret = req.headers.get('x-roka-cron')
  if (cronSecret !== null) {
    if (!env('ROKA_CRON_SECRET') || !sameSecret(cronSecret, env('ROKA_CRON_SECRET')))
      return new Response('Unauthorized', { status: 401 })
    try {
      const { kind, ref } = JSON.parse(body) as { kind: string; ref?: string | null }
      return json({ ok: true, posted: await notify(kind, ref ?? null) })
    } catch (e) {
      console.error(e)
      return json({ ok: false, error: String(e) }, 500)
    }
  }

  if (!(await verifyDiscord(req, body, env('DISCORD_PUBLIC_KEY'))))
    return new Response('Bad signature', { status: 401 })
  try {
    return json(await interaction(JSON.parse(body)))
  } catch (e) {
    console.error(e)
    return json({
      type: RESPONSE.message,
      data: { content: 'Κάτι πήγε στραβά. Δοκίμασε ξανά ή μπες στη Ρόκα.', flags: EPHEMERAL },
    })
  }
})

// ---------------------------------------------------------------- Discord → Ρόκα

interface Interaction {
  type: number
  application_id: string
  token: string
  data?: { name?: string; custom_id?: string; values?: string[] }
  member?: { user: { id: string } }
  user?: { id: string }
  message?: { id?: string; flags?: number }
}

const ephemeral = (content: string) => ({ type: RESPONSE.message, data: { content, flags: EPHEMERAL } })

async function interaction(i: Interaction) {
  if (i.type === 1) return { type: RESPONSE.pong }
  const userId = i.member?.user.id ?? i.user?.id
  if (!userId) return ephemeral('Δεν βρέθηκε ο λογαριασμός σου.')
  const sb = data.db()

  // Εντολές
  if (i.type === 2) {
    if (i.data?.name === 'είμαι')
      return { type: RESPONSE.message, data: whoAmIMessage(await data.members(sb)) }
    if (i.data?.name === 'πρόβες') return upcoming(sb, i, userId)
    return ephemeral('Άγνωστη εντολή.')
  }

  // Κουμπιά και λίστες
  if (i.type === 3) {
    const customId = i.data?.custom_id ?? ''
    if (customId === 'whoami') {
      const name = await data.linkDiscord(sb, i.data?.values?.[0] ?? '', userId)
      return {
        type: RESPONSE.update,
        data: {
          content: name
            ? `✅ Είσαι **${name}**. Τώρα πατάς τα κουμπιά στις πρόβες για να δηλώσεις.`
            : 'Δεν βρέθηκε αυτό το όνομα.',
          components: [],
        },
      }
    }

    const action = parseAction(customId)
    if (!action) return ephemeral('Αυτό το κουμπί δεν ισχύει πια.')
    const me = await data.memberByDiscord(sb, userId)
    if (!me) {
      return {
        type: RESPONSE.message,
        data: whoAmIMessage(
          await data.members(sb),
          'Πρώτα πες μου ποιο άτομο είσαι. Μετά ξαναπάτα το κουμπί.',
        ),
      }
    }

    try {
      if (action.kind === 'participation')
        await data.setParticipation(sb, action.rehearsalId, me.id, action.role)
      if (action.kind === 'cleaning') await data.setCleaning(sb, action.rehearsalId, me.id, action.status)
    } catch (e) {
      if (String(e).includes('facilitation_full'))
        return ephemeral('Η εμψύχωση αυτής της πρόβας έχει ήδη 2 άτομα. Μπορείς να έρθεις ως ηθοποιό.')
      throw e
    }

    const date = await data.rehearsalDate(sb, action.rehearsalId)
    if (!date) return ephemeral('Η πρόβα δεν υπάρχει πια.')
    const { rehearsals, orange } = await data.week(sb, date)
    const r = rehearsals.find((x) => x.id === action.rehearsalId)!
    const ctx = await context(sb, orange)

    // Το κουμπί ήταν σε ιδιωτικό μήνυμα; Αν όχι, το πάτησαν στην κάρτα του καναλιού.
    const isPrivate = ((i.message?.flags ?? 0) & EPHEMERAL) !== 0
    const cardId = isPrivate ? action.cardId : i.message?.id
    if (cardId && (action.kind === 'participation' || action.kind === 'cleaning')) {
      const { embeds, components } = rehearsalMessage(r, ctx)
      later(() => editMessage(CHANNEL.rehearsals(), env('DISCORD_BOT_TOKEN'), cardId, { embeds, components }))
    }
    return {
      type: isPrivate ? RESPONSE.update : RESPONSE.message,
      data: personalMessage(r, ctx, me.id, { editing: action.kind === 'edit', cardId }),
    }
  }

  return ephemeral('Άγνωστο αίτημα.')
}

async function context(sb: data.Db, orange: Set<string>) {
  const names = new Map((await data.members(sb)).map((m) => [m.id, m.name]))
  return { names, orange, siteUrl: SITE_URL() }
}

/** /πρόβες: οι επόμενες πρόβες, ιδιωτικά, με κουμπιά για ό,τι δεν έχει δηλώσει το άτομο. */
async function upcoming(sb: data.Db, i: Interaction, userId: string) {
  const me = await data.memberByDiscord(sb, userId)
  if (!me)
    return {
      type: RESPONSE.message,
      data: whoAmIMessage(await data.members(sb), 'Πρώτα πες μου ποιο άτομο είσαι. Μετά ξαναγράψε /πρόβες.'),
    }
  const today = athensToday()
  let { rehearsals, orange } = await data.week(sb, today)
  let next = rehearsals.filter((r) => r.date >= today && !r.cancelled)
  if (next.length === 0) {
    ;({ rehearsals, orange } = await data.week(sb, addDays(today, 7)))
    next = rehearsals.filter((r) => !r.cancelled)
  }
  if (next.length === 0) return ephemeral('Δεν υπάρχουν προγραμματισμένες πρόβες.')
  const ctx = await context(sb, orange)
  const [first, ...rest] = next.map((r) => personalMessage(r, ctx, me.id))
  for (const m of rest) later(() => followUp(i.application_id, i.token, m))
  return { type: RESPONSE.message, data: first }
}

// ---------------------------------------------------------------- Ρόκα → Discord (ειδοποιήσεις)

async function send(
  sb: data.Db,
  kind: string,
  ref: string,
  messages: unknown[],
  channelId = CHANNEL.rehearsals(),
): Promise<boolean> {
  if (!(await data.claimPost(sb, kind, ref))) return false
  try {
    for (const m of messages) await postMessage(channelId, env('DISCORD_BOT_TOKEN'), m)
    return true
  } catch (e) {
    await data.releasePost(sb, kind, ref)
    throw e
  }
}

/** Περιμένει ως `ms`. */
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * Οι φωτογραφίες των πρακτικών μιας πρόβας, σε ένα μήνυμα με την ημερομηνία της.
 * Οι σελίδες ανεβαίνουν μία μία: περιμένουμε να περάσουν 15″ χωρίς νέα σελίδα και μετά στέλνουμε
 * όσες δεν έχουν σταλεί. Κάθε σελίδα ανεβασμένη καλεί τη function, αλλά στέλνει μόνο μία κλήση.
 */
async function minutesPhotos(photoId: string) {
  const sb = data.db()
  const first = await data.minutesPhoto(sb, photoId)
  if (!first) return
  const deadline = Date.now() + 100_000
  let pending = await data.unpostedMinutes(sb, first.rehearsalId)
  while (Date.now() < deadline) {
    const newest = Math.max(0, ...pending.map((p) => Date.parse(p.createdAt)))
    if (Date.now() - newest >= 15_000) break
    await sleep(5_000)
    pending = await data.unpostedMinutes(sb, first.rehearsalId)
  }
  if (!pending.length) return
  // Όποια κλήση πάρει πρώτη αυτή την ομάδα σελίδων, στέλνει. Οι άλλες σταματούν εδώ.
  if (!(await data.claimPost(sb, 'minutes-batch', pending.at(-1)!.id))) return
  const mine: typeof pending = []
  for (const p of pending) if (await data.claimPost(sb, 'minutes-photo', p.id)) mine.push(p)
  if (!mine.length) return
  try {
    const files = await Promise.all(mine.map((p) => data.minutesFile(sb, p.path)))
    for (let i = 0; i < files.length; i += 10)
      await postFiles(
        CHANNEL.minutes(),
        env('DISCORD_BOT_TOKEN'),
        minutesPhotosMessage(first.date),
        files.slice(i, i + 10),
      )
  } catch (e) {
    for (const p of mine) await data.releasePost(sb, 'minutes-photo', p.id)
    throw e
  }
}

const active = (rs: RehearsalView[]) => rs.filter((r) => !r.cancelled)

async function notify(kind: string, ref: string | null): Promise<boolean> {
  const sb = data.db()
  const today = athensToday()

  // Σάββατο: οι πρόβες της επόμενης εβδομάδας.
  if (kind === 'week') {
    const monday = addDays(weekStart(today), 7)
    const { rehearsals, orange } = await data.week(sb, monday)
    const list = active(rehearsals)
    if (!list.length) return false
    const ctx = await context(sb, orange)
    return send(sb, 'week', monday, [
      { content: '📅 **Οι πρόβες της επόμενης εβδομάδας.** Πάτα «Δήλωσε» (ή μπες στη Ρόκα).' },
      ...list.map((r) => rehearsalMessage(r, ctx)),
    ])
  }

  // Το πρωί της πρόβας: η κάρτα της πρόβας και, αν υπάρχουν, τα πρακτικά της προηγούμενης.
  if (kind === 'today') {
    const { rehearsals, orange } = await data.week(sb, today)
    const r = active(rehearsals).find((x) => x.date === today)
    if (!r) return false
    const missing = missingText(r)
    const intro = `🎭 **Απόψε πρόβα!**${missing ? ` Λείπουν ακόμα ${missing}.` : ''}`
    const card = await send(sb, kind, r.id, [rehearsalMessage(r, await context(sb, orange), intro)])
    const prev = await data.previousRehearsal(sb, today)
    const minutes =
      !!prev?.pages &&
      (await send(sb, 'minutes-read', r.id, [minutesMessage(prev, SITE_URL())], CHANNEL.minutes()))
    return card || minutes
  }

  // Ανέβηκε σελίδα πρακτικών: οι φωτογραφίες στο κανάλι των πρακτικών (στο παρασκήνιο, δες minutesPhotos).
  if (kind === 'minutes-photo' && ref) {
    later(() => minutesPhotos(ref))
    return true
  }

  // Λίγο πριν την πρόβα έπεσαν τα ηθοποιά κάτω από το όριο. Κάθε φορά που συμβαίνει, όχι μία φορά.
  if (kind === 'drop' && ref) {
    const { rehearsals, orange } = await data.week(sb, today)
    const r = active(rehearsals).find((x) => x.id === ref)
    const text = r && dropText(r)
    if (!r || !text) return false
    await postMessage(
      CHANNEL.rehearsals(),
      env('DISCORD_BOT_TOKEN'),
      rehearsalMessage(r, await context(sb, orange), text),
    )
    return true
  }

  if (kind === 'lettuce' && ref) {
    const l = await data.lettuce(sb, ref)
    if (!l || l.archived) return false
    return send(sb, 'lettuce', ref, [lettuceMessage(l, SITE_URL())], CHANNEL.lettuces())
  }

  return false
}
