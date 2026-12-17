/**
 * Edge Function «discord»: η Ρόκα στο Discord.
 *
 * Δύο είδη αιτημάτων:
 * 1. Από το Discord (υπογεγραμμένα): εντολές /είμαι, /πρόβες και τα κουμπιά των προβών.
 * 2. Από τη βάση (pg_cron / triggers, με το μυστικό x-roka-cron): ειδοποιήσεις στο κανάλι.
 *
 * Ρυθμίσεις (Supabase → Edge Functions → Secrets): DISCORD_PUBLIC_KEY, DISCORD_BOT_TOKEN,
 * DISCORD_CHANNEL_ID, ROKA_CRON_SECRET, ROKA_SITE_URL. Δες docs/DISCORD.md.
 */
import * as data from './data.ts'
import { EPHEMERAL, followUp, json, postMessage, RESPONSE, sameSecret, verifyDiscord } from './discord.ts'
import {
  addDays,
  athensToday,
  dayLabel,
  lettuceMessage,
  minutesMessage,
  missingText,
  parseAction,
  rehearsalMessage,
  type RehearsalView,
  weekStart,
  whoAmIMessage,
} from './render.ts'

const env = (name: string) => Deno.env.get(name) ?? ''
const SITE_URL = () => env('ROKA_SITE_URL') || 'https://thop-roka.github.io/roka/'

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
  message?: { content?: string }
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
    if (i.data?.name === 'πρόβες') return upcoming(sb, i)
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
      else await data.setCleaning(sb, action.rehearsalId, me.id, action.status)
    } catch (e) {
      if (String(e).includes('facilitation_full'))
        return ephemeral('Η εμψύχωση αυτής της πρόβας έχει ήδη 2 άτομα. Μπορείς να έρθεις ως ηθοποιός.')
      throw e
    }

    const date = await data.rehearsalDate(sb, action.rehearsalId)
    if (!date) return ephemeral('Η πρόβα δεν υπάρχει πια.')
    const { rehearsals, orange } = await data.week(sb, date)
    const r = rehearsals.find((x) => x.id === action.rehearsalId)!
    const message = rehearsalMessage(r, await context(sb, orange), i.message?.content || undefined)

    // Ιδιωτική επιβεβαίωση μόνο σε όποιον πάτησε.
    later(() =>
      followUp(i.application_id, i.token, { content: confirmation(action, date), flags: EPHEMERAL }),
    )
    return { type: RESPONSE.update, data: message }
  }

  return ephemeral('Άγνωστο αίτημα.')
}

function confirmation(action: NonNullable<ReturnType<typeof parseAction>>, date: string): string {
  const day = dayLabel(date)
  if (action.kind === 'participation') {
    if (action.role === 'actor') return `✅ ${day}: έρχεσαι ως ηθοποιός.`
    if (action.role === 'facilitator') return `✅ ${day}: έρχεσαι για εμψύχωση.`
    return `✅ ${day}: δεν έρχεσαι.`
  }
  if (action.status === 'yes') return `✅ ${day}: καθαριότητα, ναι.`
  if (action.status === 'maybe') return `✅ ${day}: καθαριότητα, ίσως.`
  return `✅ ${day}: όχι καθαριότητα.`
}

async function context(sb: data.Db, orange: Set<string>) {
  const names = new Map((await data.members(sb)).map((m) => [m.id, m.name]))
  return { names, orange, siteUrl: SITE_URL() }
}

/** /πρόβες: οι επόμενες πρόβες, ιδιωτικά, με κουμπιά. */
async function upcoming(sb: data.Db, i: Interaction) {
  const today = athensToday()
  let { rehearsals, orange } = await data.week(sb, today)
  let next = rehearsals.filter((r) => r.date >= today && !r.cancelled)
  if (next.length === 0) {
    ;({ rehearsals, orange } = await data.week(sb, addDays(today, 7)))
    next = rehearsals.filter((r) => !r.cancelled)
  }
  if (next.length === 0) return ephemeral('Δεν υπάρχουν προγραμματισμένες πρόβες.')
  const ctx = await context(sb, orange)
  const [first, ...rest] = next.map((r) => ({ ...rehearsalMessage(r, ctx), flags: EPHEMERAL }))
  for (const m of rest) later(() => followUp(i.application_id, i.token, m))
  return { type: RESPONSE.message, data: first }
}

// ---------------------------------------------------------------- Ρόκα → Discord (ειδοποιήσεις)

async function send(sb: data.Db, kind: string, ref: string, messages: unknown[]): Promise<boolean> {
  if (!(await data.claimPost(sb, kind, ref))) return false
  try {
    for (const m of messages) await postMessage(env('DISCORD_CHANNEL_ID'), env('DISCORD_BOT_TOKEN'), m)
    return true
  } catch (e) {
    await data.releasePost(sb, kind, ref)
    throw e
  }
}

const active = (rs: RehearsalView[]) => rs.filter((r) => !r.cancelled)

async function notify(kind: string, ref: string | null): Promise<boolean> {
  const sb = data.db()
  const today = athensToday()

  if (kind === 'week') {
    const { rehearsals, orange } = await data.week(sb, today)
    const list = active(rehearsals).filter((r) => r.date >= today)
    if (!list.length) return false
    const ctx = await context(sb, orange)
    return send(sb, 'week', weekStart(today), [
      { content: '📅 **Οι πρόβες της εβδομάδας.** Δήλωσε με τα κουμπιά (ή στη Ρόκα).' },
      ...list.map((r) => rehearsalMessage(r, ctx)),
    ])
  }

  if (kind === 'today' || kind === 'tomorrow') {
    const date = kind === 'today' ? today : addDays(today, 1)
    const { rehearsals, orange } = await data.week(sb, date)
    const r = active(rehearsals).find((x) => x.date === date)
    if (!r) return false
    const missing = missingText(r)
    if (kind === 'tomorrow' && !missing) return false
    const intro =
      kind === 'today'
        ? `🎭 **Απόψε πρόβα!**${missing ? ` Λείπουν ακόμα ${missing}.` : ''}`
        : `⚠️ **Αύριο πρόβα και λείπουν ${missing}.** Μπορείς;`
    return send(sb, kind, r.id, [rehearsalMessage(r, await context(sb, orange), intro)])
  }

  if (kind === 'lettuce' && ref) {
    const l = await data.lettuce(sb, ref)
    if (!l || l.archived) return false
    return send(sb, 'lettuce', ref, [lettuceMessage(l, SITE_URL())])
  }

  if (kind === 'minutes' && ref) {
    const date = await data.rehearsalDate(sb, ref)
    if (!date) return false
    return send(sb, 'minutes', ref, [minutesMessage(date, SITE_URL())])
  }

  return false
}
