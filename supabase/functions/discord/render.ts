/**
 * Τα μηνύματα του Discord (κείμενο, embeds, κουμπιά). Καθαρές συναρτήσεις, χωρίς Deno και βάση,
 * ώστε να ελέγχονται με τα tests του Vitest (render.test.ts).
 */

export const MIN_ACTORS = 10
export const MIN_CLEANING = 2

export type Role = 'actor' | 'facilitator'

export interface RehearsalView {
  id: string
  date: string // YYYY-MM-DD
  startsAt: string // HH:MM(:SS)
  cleaningAt: string
  cancelled: boolean
  notes: string | null
  tags: string[]
  participations: { memberId: string; role: Role; status: 'yes' | 'no' }[]
  cleaning: { memberId: string; status: 'yes' | 'maybe' | 'no' }[]
}

export interface RenderContext {
  names: Map<string, string>
  /** Όσα είπαν «Ναι» και στις δύο πρόβες αλλά θα έρθουν στη μία. */
  orange: Set<string>
  siteUrl: string
}

// ---------------------------------------------------------------- ημερομηνίες (ώρα Ελλάδας)

const DAYS = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο']
const DAY_KEYS: Record<number, string> = { 2: 'tue', 4: 'thu' }

const utc = (iso: string) => new Date(`${iso}T12:00:00Z`)

/** Η σημερινή ημερομηνία στην Ελλάδα, ως YYYY-MM-DD. */
export function athensToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens' }).format(now)
}

export function addDays(iso: string, n: number): string {
  const d = utc(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Η Δευτέρα της εβδομάδας. */
export function weekStart(iso: string): string {
  const day = utc(iso).getUTCDay()
  return addDays(iso, -((day + 6) % 7))
}

/** «Τρίτη 22/12». */
export function dayLabel(iso: string): string {
  const d = utc(iso)
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`
}

const hhmm = (t: string) => t.slice(0, 5)

/** Link στη Ρόκα, απευθείας στη συγκεκριμένη πρόβα. */
export function rehearsalUrl(siteUrl: string, iso: string): string {
  const key = DAY_KEYS[utc(iso).getUTCDay()]
  return `${siteUrl.replace(/\/?$/, '/')}#/?w=${weekStart(iso)}${key ? `&d=${key}` : ''}`
}

// ---------------------------------------------------------------- σύνοψη

export function summarize(r: RehearsalView) {
  const yes = (role: Role) =>
    r.participations.filter((p) => p.role === role && p.status === 'yes').map((p) => p.memberId)
  const actors = yes('actor')
  const cleaningYes = r.cleaning.filter((c) => c.status === 'yes').map((c) => c.memberId)
  return {
    facilitators: yes('facilitator'),
    actors,
    actorsMissing: Math.max(0, MIN_ACTORS - actors.length),
    cleaningYes,
    cleaningMaybe: r.cleaning.filter((c) => c.status === 'maybe').map((c) => c.memberId),
    cleaningMissing: Math.max(0, MIN_CLEANING - cleaningYes.length),
  }
}

/** Τα μέλη που είναι «πορτοκαλί» την εβδομάδα: μία μέρα + «Ναι» και στις δύο πρόβες. */
export function orangeMembers(week: RehearsalView[], oneDay: string[]): Set<string> {
  const active = week.filter((r) => !r.cancelled)
  if (active.length < 2) return new Set()
  return new Set(
    oneDay.filter((m) =>
      active.every((r) => r.participations.some((p) => p.memberId === m && p.status === 'yes')),
    ),
  )
}

// ---------------------------------------------------------------- μηνύματα

/** Μήνυμα που το βλέπει μόνο ένα άτομο. */
const EPHEMERAL_FLAG = 64

/** Κουμπιά Discord (components). */
const BUTTON = { primary: 1, secondary: 2, success: 3, danger: 4, link: 5 } as const

const button = (label: string, custom_id: string, style: number, emoji?: string) => ({
  type: 2,
  style,
  label,
  custom_id,
  ...(emoji ? { emoji: { name: emoji } } : {}),
})
const linkButton = (label: string, url: string) => ({ type: 2, style: BUTTON.link, label, url })
const row = (...components: unknown[]) => ({ type: 1, components })

/** Η κάρτα της πρόβας στο κανάλι: ίδια για όλα τα άτομα, με ένα κουμπί «Δήλωσε». */
export function rehearsalMessage(r: RehearsalView, ctx: RenderContext, intro?: string) {
  const s = summarize(r)
  const name = (id: string) => (ctx.names.get(id) ?? 'Κάποιο μέλος') + (ctx.orange.has(id) ? ' 🟠' : '')
  const list = (ids: string[]) => (ids.length ? ids.map(name).join(', ') : '—')
  const title = `🎭 ${dayLabel(r.date)} · πρόβα ${hhmm(r.startsAt)}`
  const url = rehearsalUrl(ctx.siteUrl, r.date)

  if (r.cancelled) {
    return {
      content: intro,
      embeds: [{ title: `${title} · ακυρώθηκε`, color: 0x9ca3af, url }],
      components: [],
      allowed_mentions: { parse: [] },
    }
  }

  const orangeCount = s.actors.filter((id) => ctx.orange.has(id)).length
  const actorsTitle =
    s.actorsMissing === 0
      ? `Ηθοποιά — ${s.actors.length} ✅${orangeCount ? ' (με τους πορτοκαλί)' : ''}`
      : `Ηθοποιά — ${s.actors.length} · λείπουν ${s.actorsMissing}`
  const cleaningTitle =
    s.cleaningMissing === 0
      ? `🧹 Καθαριότητα ${hhmm(r.cleaningAt)} — ${s.cleaningYes.length} ✅`
      : `🧹 Καθαριότητα ${hhmm(r.cleaningAt)} — ${s.cleaningYes.length}/${MIN_CLEANING}`
  const fields = [
    { name: 'Εμψύχωση', value: list(s.facilitators) },
    { name: actorsTitle, value: list(s.actors) },
    {
      name: cleaningTitle,
      value:
        list(s.cleaningYes) +
        (s.cleaningMaybe.length ? `\nΊσως: ${s.cleaningMaybe.map(name).join(', ')}` : ''),
    },
  ]
  if (r.tags.length) fields.unshift({ name: 'Σημαιάκια', value: r.tags.map((t) => `🚩 ${t}`).join('  ') })
  if (r.notes) fields.push({ name: 'Σημειώσεις', value: r.notes.slice(0, 1000) })
  const ok = s.actorsMissing === 0 && s.cleaningMissing === 0

  return {
    content: intro,
    embeds: [
      {
        title,
        url,
        color: ok ? 0x2e7d4f : 0xd9a400,
        fields,
        footer: orangeCount ? { text: '🟠 = θα έρθει σε μία από τις δύο πρόβες της εβδομάδας' } : undefined,
      },
    ],
    components: [row(button('Δήλωσε', `d:${r.id}`, BUTTON.success, '✋'), linkButton('Στη Ρόκα', url))],
    allowed_mentions: { parse: [] },
  }
}

/** Τι έχει δηλώσει ένα άτομο σε μία πρόβα. Κενό = τίποτα ακόμα. */
export function myAnswers(r: RehearsalView, memberId: string): string[] {
  const p = r.participations.find((x) => x.memberId === memberId)
  const c = r.cleaning.find((x) => x.memberId === memberId)
  const out: string[] = []
  if (p)
    out.push(
      p.status === 'no'
        ? '❌ Δεν έρχεσαι'
        : p.role === 'actor'
          ? '✅ Έρχεσαι ως ηθοποιό'
          : '✅ Έρχεσαι για εμψύχωση',
    )
  if (c)
    out.push(
      { yes: '🧹 Καθαριότητα: ναι', maybe: '🧹 Καθαριότητα: ίσως', no: '🧹 Όχι καθαριότητα' }[c.status],
    )
  return out
}

/**
 * Η ίδια πρόβα, ιδιωτικά για ένα άτομο: κουμπιά μόνο για ό,τι δεν έχει δηλώσει, και «Αλλαγή» για τα υπόλοιπα.
 * `cardId`: το μήνυμα του καναλιού που πρέπει να ενημερωθεί μετά τη δήλωση (αν ξεκίνησε από εκεί).
 */
export function personalMessage(
  r: RehearsalView,
  ctx: RenderContext,
  memberId: string,
  { editing = false, cardId }: { editing?: boolean; cardId?: string } = {},
) {
  const card = rehearsalMessage(r, ctx)
  const answers = myAnswers(r, memberId)
  const content = answers.length ? `**Εσύ:** ${answers.join(' · ')}` : 'Δεν έχεις δηλώσει ακόμα.'
  if (r.cancelled) return { ...card, content, flags: EPHEMERAL_FLAG }

  const suffix = cardId ? `:${cardId}` : ''
  const askPart = editing || !r.participations.some((p) => p.memberId === memberId)
  const askCleaning = editing || !r.cleaning.some((c) => c.memberId === memberId)
  const components: unknown[] = []
  if (askPart)
    components.push(
      row(
        button('Ηθοποιό', `p:${r.id}:actor${suffix}`, BUTTON.success, '🎭'),
        button('Εμψύχωση', `p:${r.id}:facilitator${suffix}`, BUTTON.primary, '✨'),
        button('Δεν έρχομαι', `p:${r.id}:no${suffix}`, BUTTON.secondary),
      ),
    )
  if (askCleaning)
    components.push(
      row(
        button('Καθαριότητα', `c:${r.id}:yes${suffix}`, BUTTON.success, '🧹'),
        button('Ίσως', `c:${r.id}:maybe${suffix}`, BUTTON.secondary),
        button('Όχι καθαριότητα', `c:${r.id}:no${suffix}`, BUTTON.secondary),
      ),
    )
  if (answers.length && !editing)
    components.push(row(button('Αλλαγή', `e:${r.id}:open${suffix}`, BUTTON.secondary, '✏️')))
  return { ...card, content, components, flags: EPHEMERAL_FLAG }
}

/** Τι λείπει, σε μία πρόταση (για το «απόψε»). Κενό = δεν λείπει τίποτα. */
export function missingText(r: RehearsalView): string {
  const s = summarize(r)
  const parts: string[] = []
  if (s.actorsMissing) parts.push(s.actorsMissing === 1 ? '1 ηθοποιό' : `${s.actorsMissing} ηθοποιά`)
  if (s.cleaningMissing)
    parts.push(
      s.cleaningMissing === 1 ? '1 άτομο για καθαριότητα' : `${s.cleaningMissing} άτομα για καθαριότητα`,
    )
  return parts.join(' και ')
}

/** «Δεν φτάνουμε πια», λίγο πριν την πρόβα. Κενό = τα ηθοποιά είναι (ξανά) αρκετά. */
export function dropText(r: RehearsalView): string {
  const { actors, actorsMissing } = summarize(r)
  if (!actorsMissing) return ''
  return `⚠️ **Κάποιο άτομο βγήκε και δεν φτάνουμε πια για την αποψινή πρόβα:** ${actors.length} από ${MIN_ACTORS} ηθοποιά. Μπορεί κάποιο άλλο άτομο να έρθει;`
}

export function lettuceMessage(
  l: { name: string; url: string; deadline: string; for_everyone: boolean },
  siteUrl: string,
) {
  const ask = l.for_everyone
    ? ' Αφορά όλα τα άτομα: μόλις το συμπληρώσεις, πάτα «Το συμπλήρωσα» στη Ρόκα.'
    : ''
  return {
    content: `🥬 **Νέο μαρούλι:** ${l.name}\nΩς ${dayLabel(l.deadline)}.${ask}`,
    components: [row(linkButton('Άνοιγμα', l.url), linkButton('Στη Ρόκα', siteUrl))],
    allowed_mentions: { parse: [] },
  }
}

/** Link στη Ρόκα που ανοίγει κατευθείαν τα πρακτικά μιας πρόβας. */
export function minutesUrl(siteUrl: string, rehearsalId: string): string {
  return `${siteUrl.replace(/\/?$/, '/')}#/?m=${rehearsalId}`
}

/**
 * Τα πρακτικά μιας πρόβας: την επόμενη μέρα («ανέβηκαν») και το πρωί της επόμενης πρόβας («διάβασέ τα»).
 */
export function minutesMessage(
  prev: { id: string; date: string; pages: number },
  siteUrl: string,
  when: 'dayAfter' | 'nextRehearsal' = 'nextRehearsal',
) {
  const pages = prev.pages === 1 ? '1 σελίδα' : `${prev.pages} σελίδες`
  const text =
    when === 'dayAfter'
      ? `📖 **Ανέβηκαν τα πρακτικά της χθεσινής πρόβας** (${dayLabel(prev.date)}, ${pages}). Αν έλειπες, διάβασέ τα.`
      : `📖 **Απόψε πρόβα! Διάβασε πρώτα τα πρακτικά της προηγούμενης** (${dayLabel(prev.date)}, ${pages}).`
  return {
    content: text,
    components: [row(linkButton('Τα πρακτικά', minutesUrl(siteUrl, prev.id)))],
    allowed_mentions: { parse: [] },
  }
}

/** Η λίστα ονομάτων για το «/είμαι» (Discord: ως 25 επιλογές). */
export function whoAmIMessage(members: { id: string; name: string }[], note?: string) {
  return {
    content: `${note ? note + '\n' : ''}Ποιο άτομο της ομάδας είσαι; Το διαλέγεις μία φορά.`,
    components: [
      row({
        type: 3,
        custom_id: 'whoami',
        placeholder: 'Διάλεξε το όνομά σου',
        options: members.slice(0, 25).map((m) => ({ label: m.name, value: m.id })),
      }),
    ],
    flags: EPHEMERAL_FLAG,
  }
}

export type Action = { rehearsalId: string; cardId?: string } & (
  | { kind: 'declare' }
  | { kind: 'edit' }
  | { kind: 'participation'; role: Role | null }
  | { kind: 'cleaning'; status: 'yes' | 'maybe' | 'no' }
)

/** Διαβάζει το custom_id ενός κουμπιού: είδος:πρόβα:τιμή:μήνυμα καναλιού. */
export function parseAction(customId: string): Action | null {
  const [kind, rehearsalId, value, card] = customId.split(':')
  if (!rehearsalId || !/^[0-9a-f-]{36}$/i.test(rehearsalId)) return null
  if (card !== undefined && !/^\d{1,20}$/.test(card)) return null
  const base = { rehearsalId, ...(card ? { cardId: card } : {}) }
  if (kind === 'd') return { ...base, kind: 'declare' }
  if (kind === 'e') return { ...base, kind: 'edit' }
  if (kind === 'p' && (value === 'actor' || value === 'facilitator' || value === 'no'))
    return { ...base, kind: 'participation', role: value === 'no' ? null : value }
  if (kind === 'c' && (value === 'yes' || value === 'maybe' || value === 'no'))
    return { ...base, kind: 'cleaning', status: value }
  return null
}
