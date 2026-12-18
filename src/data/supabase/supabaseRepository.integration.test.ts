// @vitest-environment node
/**
 * Το Supabase repository απέναντι στην τοπική βάση (npm run db:start, με το seed).
 * Τρέχει μόνο όταν δοθούν τα στοιχεία της τοπικής βάσης:
 *
 *   SUPABASE_TEST_URL=http://127.0.0.1:54321 SUPABASE_TEST_ANON_KEY=<ANON_KEY από `supabase status`> npm test
 *
 * Γράφει στην τοπική βάση. Το `npm run db:reset` την επαναφέρει.
 */
import { addDays } from 'date-fns'
import type { Repository } from '../repository'
import { toIso } from '../../domain/week'
import { createSupabaseRepository } from './supabaseRepository'

const env = import.meta.env as Record<string, string | undefined>
const url = env.SUPABASE_TEST_URL
const anonKey = env.SUPABASE_TEST_ANON_KEY

describe.skipIf(!url || !anonKey)('Supabase repository (τοπική βάση)', () => {
  let repo: Repository
  const today = new Date()
  const from = toIso(today)
  const to = toIso(addDays(today, 60))

  beforeAll(() => {
    repo = createSupabaseRepository({ url: url!, anonKey: anonKey!, groupEmail: 'omada@roka.app' })
  })

  it('δεν δίνει δεδομένα χωρίς κωδικό ομάδας', async () => {
    expect(await repo.isSignedIn()).toBe(false)
    await expect(repo.listMembers()).rejects.toThrow(/permission denied/)
  })

  it('απορρίπτει λάθος κωδικό ομάδας', async () => {
    await expect(repo.signIn('λάθος')).rejects.toMatchObject({ code: 'wrong_code' })
  })

  it('συνδέεται και διαβάζει μέλη και πρόβες', async () => {
    await repo.signIn('demo-roka')
    expect(await repo.isSignedIn()).toBe(true)
    expect((await repo.listMembers()).length).toBeGreaterThanOrEqual(20)
    const rehearsals = await repo.listRehearsals(from, to)
    expect(rehearsals.length).toBeGreaterThan(4)
    expect(rehearsals[0].rehearsal.startsAt).toBe('20:00')
    expect(rehearsals[0].rehearsal.cleaningAt).toBe('19:30')
  })

  it('δηλώνει, σχολιάζει, αλλάζει σε Όχι και κρατά το όριο της εμψύχωσης', async () => {
    const members = await repo.listMembers()
    const [a, b, c] = members.slice(-3)
    const target = (await repo.listRehearsals(from, to)).at(-1)!.rehearsal.id
    const bundle = async () => (await repo.listRehearsals(from, to)).find((x) => x.rehearsal.id === target)!

    await repo.setParticipation({ rehearsalId: target, memberId: a.id, role: 'facilitator' })
    await repo.setParticipation({ rehearsalId: target, memberId: b.id, role: 'facilitator' })
    await expect(
      repo.setParticipation({ rehearsalId: target, memberId: c.id, role: 'facilitator' }),
    ).rejects.toMatchObject({ code: 'facilitation_full' })

    await repo.setParticipation({ rehearsalId: target, memberId: c.id, role: 'actor' })
    await repo.setParticipationComment({ rehearsalId: target, memberId: c.id, comment: 'θα αργήσω' })
    expect((await bundle()).participations.find((p) => p.memberId === c.id)).toMatchObject({
      role: 'actor',
      status: 'yes',
      comment: 'θα αργήσω',
    })

    await repo.setParticipation({ rehearsalId: target, memberId: b.id, role: null })
    await repo.setParticipation({ rehearsalId: target, memberId: c.id, role: 'facilitator' })
    expect(
      (await bundle()).participations.filter((p) => p.role === 'facilitator' && p.status === 'yes'),
    ).toHaveLength(2)

    await repo.setCleaning({ rehearsalId: target, memberId: a.id, status: 'maybe' })
    await repo.setCleaningComment({ rehearsalId: target, memberId: a.id, comment: 'αν προλάβω' })
    expect((await bundle()).cleaning.find((x) => x.memberId === a.id)).toMatchObject({
      status: 'maybe',
      comment: 'αν προλάβω',
    })

    const changes = await repo.listChanges(toIso(addDays(today, -1)), from)
    expect(changes.some((ch) => ch.memberId === c.id && ch.comment === 'θα αργήσω')).toBe(true)
  })

  it('κάνει μαζική δήλωση, σημαιάκια και «μόνο μία μέρα»', async () => {
    const [member] = (await repo.listMembers()).slice(-4)
    const rehearsals = await repo.listRehearsals(from, to)
    const ids = rehearsals.slice(-4).map((r) => r.rehearsal.id)
    expect(await repo.bulkParticipation({ memberId: member.id, rehearsalIds: ids })).toBeGreaterThan(0)
    expect(await repo.bulkParticipation({ memberId: member.id, rehearsalIds: ids })).toBe(0)

    await repo.addRehearsalTag({ rehearsalId: ids[0], label: 'ΚΙΝΗΣΗ', memberId: member.id })
    const tagged = (await repo.listRehearsals(from, to)).find((r) => r.rehearsal.id === ids[0])!
    expect(tagged.tags.map((t) => t.label)).toContain('Κίνηση')
    await repo.removeRehearsalTag({
      rehearsalId: ids[0],
      tagId: tagged.tags.find((t) => t.label === 'Κίνηση')!.id,
    })

    const monday = toIso(addDays(today, (8 - today.getDay()) % 7 || 7))
    await repo.setOneDayWeek({ memberId: member.id, weekStart: monday, value: true })
    expect(await repo.listOneDayWeeks(monday, toIso(addDays(today, 14)))).toContainEqual({
      memberId: member.id,
      weekStart: monday,
    })
    await repo.setOneDayWeek({ memberId: member.id, weekStart: monday, value: false })
  })

  it('προσθέτει μαρούλι και το σημειώνει ως συμπληρωμένο', async () => {
    const [member] = await repo.listMembers()
    await repo.addLettuce({
      forEveryone: true,
      name: 'Test μαρούλι',
      url: 'https://example.org/test',
      deadline: to,
      memberId: member.id,
    })
    const lettuce = (await repo.listLettuces()).find((l) => l.name === 'Test μαρούλι')!
    await repo.setLettuceDone({ lettuceId: lettuce.id, memberId: member.id, done: true })
    expect((await repo.listLettuces()).find((l) => l.id === lettuce.id)!.doneBy).toContain(member.id)
    await repo.archiveLettuce(lettuce.id)
    expect((await repo.listLettuces()).some((l) => l.id === lettuce.id)).toBe(false)
  })

  it('ανεβάζει πρακτικά και τα δίνει με υπογεγραμμένο link', async () => {
    const [member] = await repo.listMembers()
    const past = await repo.listRehearsals(toIso(addDays(today, -30)), toIso(addDays(today, -1)))
    const rehearsal = past.at(-1)?.rehearsal ?? (await repo.listRehearsals(from, to))[0].rehearsal
    const png = Uint8Array.from(
      atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='),
      (ch) => ch.charCodeAt(0),
    )
    await repo.uploadMinutes({
      rehearsalId: rehearsal.id,
      file: new Blob([png], { type: 'image/png' }),
      memberId: member.id,
      text: 'δοκιμή',
    })
    const entry = (await repo.listMinutes()).find((e) => e.rehearsalId === rehearsal.id)
    expect(entry?.rehearsalDate).toBe(rehearsal.date)
    const photos = await repo.minutesPhotos(rehearsal.id)
    const photo = photos.at(-1)!
    expect(photo.text).toBe('δοκιμή')
    expect((await fetch(photo.url)).status).toBe(200)

    // Διαγραφή: φεύγει η εγγραφή και το αρχείο (το παλιό link δεν δίνει πια την εικόνα).
    await repo.deleteMinutesPhoto(photo.id)
    expect((await repo.minutesPhotos(rehearsal.id)).some((p) => p.id === photo.id)).toBe(false)
    expect((await fetch(photo.url)).status).not.toBe(200)
  })
})
