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
    components: [
      row(
        button('Ηθοποιός', `p:${r.id}:actor`, BUTTON.success, '🎭'),
        button('Εμψύχωση', `p:${r.id}:facilitator`, BUTTON.primary, '✨'),
        button('Δεν έρχομαι', `p:${r.id}:no`, BUTTON.secondary),
      ),
      row(
        button('Καθαριότητα', `c:${r.id}:yes`, BUTTON.success, '🧹'),
        button('Ίσως', `c:${r.id}:maybe`, BUTTON.secondary),
        button('Όχι καθαριότητα', `c:${r.id}:no`, BUTTON.secondary),
        linkButton('Στη Ρόκα', url),
      ),
    ],
    allowed_mentions: { parse: [] },
  }
}

/** Τι λείπει, σε μία πρόταση (για το «αύριο»). Κενό = δεν λείπει τίποτα. */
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

export function lettuceMessage(l: { name: string; url: string; deadline: string }, siteUrl: string) {
  return {
    content: `🥬 **Νέο μαρούλι:** ${l.name}\nΩς ${dayLabel(l.deadline)}. Μόλις το συμπληρώσεις, πάτα «Το συμπλήρωσα» στη Ρόκα.`,
    components: [row(linkButton('Άνοιγμα', l.url), linkButton('Στη Ρόκα', siteUrl))],
    allowed_mentions: { parse: [] },
  }
}

export function minutesMessage(date: string, siteUrl: string) {
  return {
    content: `📝 Ανέβηκαν τα πρακτικά της πρόβας **${dayLabel(date)}**.`,
    components: [row(linkButton('Δες τα στη Ρόκα', siteUrl))],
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
    flags: 64,
  }
}

export type Action =
  | { kind: 'participation'; rehearsalId: string; role: Role | null }
  | { kind: 'cleaning'; rehearsalId: string; status: 'yes' | 'maybe' | 'no' }

/** Διαβάζει το custom_id ενός κουμπιού. */
export function parseAction(customId: string): Action | null {
  const [kind, rehearsalId, value] = customId.split(':')
  if (!rehearsalId || !/^[0-9a-f-]{36}$/i.test(rehearsalId)) return null
  if (kind === 'p' && (value === 'actor' || value === 'facilitator' || value === 'no'))
    return { kind: 'participation', rehearsalId, role: value === 'no' ? null : value }
  if (kind === 'c' && (value === 'yes' || value === 'maybe' || value === 'no'))
    return { kind: 'cleaning', rehearsalId, status: value }
  return null
}
