import {
  addDays,
  athensToday,
  dayLabel,
  dropText,
  lettuceMessage,
  minutesMessage,
  missingText,
  orangeMembers,
  parseAction,
  personalMessage,
  rehearsalMessage,
  rehearsalUrl,
  type RehearsalView,
  weekStart,
} from './render.ts'

const R = '11111111-1111-1111-1111-111111111111'
const yes = (ids: string[], role: 'actor' | 'facilitator' = 'actor') =>
  ids.map((memberId) => ({ memberId, role, status: 'yes' as const }))

function rehearsal(over: Partial<RehearsalView> = {}): RehearsalView {
  return {
    id: R,
    date: '2026-12-22',
    startsAt: '20:00:00',
    cleaningAt: '19:30:00',
    cancelled: false,
    notes: null,
    tags: [],
    participations: [],
    cleaning: [],
    ...over,
  }
}
const ctx = (orange: string[] = []) => ({
  names: new Map(Array.from({ length: 12 }, (_, i) => [`m${i}`, `Μέλος ${i}`])),
  orange: new Set(orange),
  siteUrl: 'https://thop-roka.github.io/roka/',
})

const buttons = (m: { components: unknown[] }) =>
  m.components
    .flatMap((row) => (row as { components: { custom_id?: string }[] }).components)
    .map((b) => b.custom_id)
    .filter(Boolean)

describe('Discord: ημερομηνίες', () => {
  it('ώρα Ελλάδας, εβδομάδα, ετικέτες', () => {
    // 23:30 UTC στις 16/12 είναι ήδη 17/12 στην Ελλάδα.
    expect(athensToday(new Date('2026-12-16T23:30:00Z'))).toBe('2026-12-17')
    expect(weekStart('2026-12-24')).toBe('2026-12-21')
    expect(weekStart('2026-12-27')).toBe('2026-12-21')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(dayLabel('2026-12-22')).toBe('Τρίτη 22/12')
    expect(rehearsalUrl('https://x.org/roka', '2026-12-24')).toBe('https://x.org/roka/#/?w=2026-12-21&d=thu')
  })
})

describe('Discord: μήνυμα πρόβας', () => {
  it('δείχνει τι λείπει και έχει κουμπιά', () => {
    const r = rehearsal({
      participations: [...yes(['m0', 'm1'], 'facilitator'), ...yes(['m2', 'm3', 'm4'])],
      cleaning: [
        { memberId: 'm2', status: 'yes' },
        { memberId: 'm3', status: 'maybe' },
      ],
      tags: ['Μάσκες'],
    })
    const m = rehearsalMessage(r, ctx(), 'Απόψε!')
    expect(m.content).toBe('Απόψε!')
    const fields = m.embeds[0].fields!
    expect(fields.map((f) => f.name)).toEqual([
      'Σημαιάκια',
      'Εμψύχωση',
      'Ηθοποιά — 3 · λείπουν 7',
      '🧹 Καθαριότητα 19:30 — 1/2',
    ])
    expect(fields[3].value).toBe('Μέλος 2\nΊσως: Μέλος 3')
    expect(buttons(m)).toEqual([`d:${R}`])
    expect(missingText(r)).toBe('7 ηθοποιά και 1 άτομο για καθαριότητα')
    expect(m.allowed_mentions).toEqual({ parse: [] })
  })

  it('πλήρης πρόβα με πορτοκαλί', () => {
    const ids = Array.from({ length: 10 }, (_, i) => `m${i}`)
    const r = rehearsal({
      participations: yes(ids),
      cleaning: [
        { memberId: 'm0', status: 'yes' },
        { memberId: 'm1', status: 'yes' },
      ],
    })
    const m = rehearsalMessage(r, ctx(['m9']))
    expect(m.embeds[0].fields![1].name).toBe('Ηθοποιά — 10 ✅ (με τους πορτοκαλί)')
    expect(m.embeds[0].fields![1].value).toContain('Μέλος 9 🟠')
    expect(missingText(r)).toBe('')
  })

  it('λέει ότι δεν φτάνουμε πια, μόνο κάτω από το όριο', () => {
    const ids = Array.from({ length: 10 }, (_, i) => `m${i}`)
    expect(dropText(rehearsal({ participations: yes(ids.slice(0, 9)) }))).toContain('9 από 10 ηθοποιά')
    expect(dropText(rehearsal({ participations: yes(ids) }))).toBe('')
  })

  it('ακυρωμένη πρόβα: χωρίς κουμπιά', () => {
    const m = rehearsalMessage(rehearsal({ cancelled: true }), ctx())
    expect(m.embeds[0].title).toContain('ακυρώθηκε')
    expect(m.components).toEqual([])
  })

  it('πορτοκαλί μόνο με «Ναι» και στις δύο πρόβες', () => {
    const tue = rehearsal({ participations: yes(['a', 'b']) })
    const thu = rehearsal({ id: 'x', date: '2026-12-24', participations: yes(['a']) })
    expect([...orangeMembers([tue, thu], ['a', 'b'])]).toEqual(['a'])
  })
})

describe('Discord: προσωπικό μήνυμα', () => {
  const part = [`p:${R}:actor`, `p:${R}:facilitator`, `p:${R}:no`]
  const clean = [`c:${R}:yes`, `c:${R}:maybe`, `c:${R}:no`]

  it('χωρίς δήλωση: όλα τα κουμπιά', () => {
    const m = personalMessage(rehearsal(), ctx(), 'm0')
    expect(m.content).toBe('Δεν έχεις δηλώσει ακόμα.')
    expect(buttons(m)).toEqual([...part, ...clean])
    expect(m.flags).toBe(64)
  })

  it('δήλωσε μόνο για την πρόβα: μένουν τα κουμπιά της καθαριότητας και η «Αλλαγή»', () => {
    const m = personalMessage(rehearsal({ participations: yes(['m0', 'm1']) }), ctx(), 'm0')
    expect(m.content).toBe('**Εσύ:** ✅ Έρχεσαι ως ηθοποιό')
    expect(buttons(m)).toEqual([...clean, `e:${R}:open`])
  })

  it('τα δήλωσε όλα: μόνο «Αλλαγή», που τα ξαναφέρνει', () => {
    const r = rehearsal({
      participations: [{ memberId: 'm0', role: 'actor', status: 'no' }],
      cleaning: [{ memberId: 'm0', status: 'maybe' }],
    })
    expect(personalMessage(r, ctx(), 'm0').content).toBe('**Εσύ:** ❌ Δεν έρχεσαι · 🧹 Καθαριότητα: ίσως')
    expect(buttons(personalMessage(r, ctx(), 'm0'))).toEqual([`e:${R}:open`])
    expect(buttons(personalMessage(r, ctx(), 'm0', { editing: true }))).toEqual([...part, ...clean])
  })

  it('θυμάται την κάρτα του καναλιού, μέσα στο όριο των 100 χαρακτήρων', () => {
    const ids = buttons(personalMessage(rehearsal(), ctx(), 'm0', { cardId: '1234567890123456789' }))
    expect(parseAction(ids[1]!)).toEqual({
      kind: 'participation',
      rehearsalId: R,
      role: 'facilitator',
      cardId: '1234567890123456789',
    })
    expect(Math.max(...ids.map((x) => x!.length))).toBeLessThanOrEqual(100)
  })
})

describe('Discord: κουμπιά', () => {
  it('διαβάζει μόνο έγκυρα custom_id', () => {
    expect(parseAction(`p:${R}:actor`)).toEqual({ kind: 'participation', rehearsalId: R, role: 'actor' })
    expect(parseAction(`p:${R}:no`)).toEqual({ kind: 'participation', rehearsalId: R, role: null })
    expect(parseAction(`c:${R}:maybe`)).toEqual({ kind: 'cleaning', rehearsalId: R, status: 'maybe' })
    expect(parseAction(`d:${R}`)).toEqual({ kind: 'declare', rehearsalId: R })
    expect(parseAction(`p:${R}:admin`)).toBeNull()
    expect(parseAction(`p:${R}:actor:../x`)).toBeNull()
    expect(parseAction('p:not-a-uuid:actor')).toBeNull()
  })
})

describe('Discord: μαρούλια και πρακτικά', () => {
  const site = 'https://thop-roka.github.io/roka/'
  const l = { name: 'Φόρμα', url: 'https://example.org', deadline: '2026-12-22' }

  it('ζητά «Το συμπλήρωσα» μόνο για μαρούλια που αφορούν όλα τα άτομα', () => {
    expect(lettuceMessage({ ...l, for_everyone: true }, site).content).toContain('Το συμπλήρωσα')
    expect(lettuceMessage({ ...l, for_everyone: false }, site).content).toBe(
      '🥬 **Νέο μαρούλι:** Φόρμα\nΩς Τρίτη 22/12.',
    )
  })

  it('στέλνει link που ανοίγει τα πρακτικά της προηγούμενης πρόβας', () => {
    const m = minutesMessage({ id: R, date: '2026-12-17', pages: 3 }, site)
    expect(m.content).toContain('Πέμπτη 17/12, 3 σελίδες')
    expect(minutesMessage({ id: R, date: '2026-12-17', pages: 1 }, site, 'dayAfter').content).toBe(
      '📖 **Ανέβηκαν τα πρακτικά της χθεσινής πρόβας** (Πέμπτη 17/12, 1 σελίδα). Αν έλειπες, διάβασέ τα.',
    )
    expect(m.components[0]).toEqual({
      type: 1,
      components: [{ type: 2, style: 5, label: 'Τα πρακτικά', url: `${site}#/?m=${R}` }],
    })
  })
})
