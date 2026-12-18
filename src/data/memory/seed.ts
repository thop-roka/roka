/**
 * Ψεύτικα δεδομένα για το demo. Τα ονόματα είναι επινοημένα:
 * το repository είναι δημόσιο, άρα εδώ δεν μπαίνουν ποτέ πραγματικά μέλη ή τηλέφωνα.
 */
import { addDays, parseISO } from 'date-fns'
import type { Member, Participation } from '../../domain/types'
import { shiftWeek, toIso, weekStartOf } from '../../domain/week'
import { emptyState, generateRehearsals, type MemoryState } from './state'

const NAMES = [
  'Άρης',
  'Βέρα',
  'Γαλάτεια',
  'Δανάη',
  'Ερμής',
  'Ζωή',
  'Ηλέκτρα',
  'Θησέας',
  'Ίρις',
  'Κίρκη',
  'Λέανδρος',
  'Μυρτώ',
  'Νεφέλη',
  'Ξανθή',
  'Ορέστης',
  'Πηνελόπη',
  'Ραλλού',
  'Σπύρος',
  'Τιτίκα',
  'Φοίβος',
]

export function demoSeed(today: Date): MemoryState {
  const s = emptyState()
  s.members = NAMES.map<Member>((name, i) => ({
    id: `m-${i + 1}`,
    name,
    phone: i % 2 === 0 ? `+3069000000${String(i + 1).padStart(2, '0')}` : null,
    isCoordinator: name === 'Ζωή',
    canCancelRehearsals: name === 'Ζωή',
    canArchiveLettuces: name === 'Ζωή',
    active: true,
  }))
  const id = (name: string) => s.members.find((m) => m.name === name)!.id

  const thisWeek = weekStartOf(today)
  s.rehearsals = generateRehearsals(shiftWeek(thisWeek, -2), 8)
  const [prevTue, prevThu, , , tue, thu, nextTue] = s.rehearsals

  const stamp = (n: number) =>
    toIso(addDays(parseISO(thisWeek), -7)) + `T10:00:${String(n).padStart(2, '0')}Z`
  let n = 0
  const yes = (rehearsalId: string, names: string[], role: Participation['role'] = 'actor') =>
    names.forEach((name) =>
      s.participations.push({
        rehearsalId,
        memberId: id(name),
        role,
        status: 'yes',
        comment: null,
        updatedAt: stamp(n++),
      }),
    )

  // Αυτή την εβδομάδα: Τρίτη λίγο κάτω από το όριο, Πέμπτη «ίσως» λόγω πορτοκαλί.
  yes(tue.id, ['Θησέας'], 'facilitator')
  yes(tue.id, ['Άρης', 'Βέρα', 'Γαλάτεια', 'Δανάη', 'Ερμής', 'Ηλέκτρα', 'Ίρις', 'Κίρκη', 'Λέανδρος'])
  yes(thu.id, ['Μυρτώ', 'Νεφέλη'], 'facilitator')
  yes(thu.id, [
    'Βέρα',
    'Δανάη',
    'Ξανθή',
    'Ορέστης',
    'Πηνελόπη',
    'Ραλλού',
    'Σπύρος',
    'Τιτίκα',
    'Φοίβος',
    'Άρης',
    'Κίρκη',
  ])
  yes(nextTue.id, ['Ηλέκτρα', 'Ίρις', 'Ζωή'])
  yes(prevTue.id, ['Άρης', 'Βέρα', 'Γαλάτεια'])
  yes(prevThu.id, ['Δανάη', 'Ερμής'])

  // «Μόνο μία μέρα» (εξεταστική): Βέρα και Δανάη είπαν Ναι και στις δύο → πορτοκαλί.
  s.oneDay.push({ memberId: id('Βέρα'), weekStart: thisWeek }, { memberId: id('Δανάη'), weekStart: thisWeek })

  const comment = (rehearsalId: string, name: string, text: string) => {
    s.participations.find((p) => p.rehearsalId === rehearsalId && p.memberId === id(name))!.comment = text
  }
  comment(tue.id, 'Γαλάτεια', 'Θα αργήσω 15′, έχω μάθημα ως τις 20:00.')
  comment(thu.id, 'Μυρτώ', 'Φέρνω μουσική για το ζέσταμα.')

  s.cleaning.push(
    { rehearsalId: tue.id, memberId: id('Άρης'), status: 'yes', comment: null, updatedAt: stamp(n++) },
    {
      rehearsalId: tue.id,
      memberId: id('Ζωή'),
      status: 'maybe',
      comment: 'Αν σχολάσω νωρίς.',
      updatedAt: stamp(n++),
    },
    { rehearsalId: thu.id, memberId: id('Ορέστης'), status: 'yes', comment: null, updatedAt: stamp(n++) },
    {
      rehearsalId: thu.id,
      memberId: id('Ραλλού'),
      status: 'yes',
      comment: 'Μπορώ μέχρι 19:55.',
      updatedAt: stamp(n++),
    },
  )

  s.tags = ['Νέα θεατρικά εργαλεία', 'Κίνηση', 'Κείμενο', 'Αυτοσχεδιασμός', 'Φωνή', 'Ζέσταμα με μουσική'].map(
    (label, i) => ({ id: `t-${i + 1}`, label }),
  )
  s.rehearsalTags.push({ rehearsalId: tue.id, tagId: 't-1' }, { rehearsalId: thu.id, tagId: 't-2' })

  s.lettuces = [
    {
      id: 'l-1',
      name: 'Φόρμα συμμετοχής παράστασης',
      url: 'https://example.org/forma',
      deadline: toIso(addDays(today, 5)),
      createdBy: id('Ζωή'),
      forEveryone: true,
    },
    {
      id: 'l-2',
      name: 'Ψηφοφορία για το νέο έργο',
      url: 'https://example.org/psifoforia',
      deadline: toIso(addDays(today, 15)),
      createdBy: id('Ζωή'),
      forEveryone: false,
    },
  ]
  s.lettuceDone = NAMES.slice(0, 9).map((name) => ({ lettuceId: 'l-1', memberId: id(name) }))

  s.minutes.push({
    id: 'p-0',
    rehearsalId: prevTue.id,
    url: `${import.meta.env.BASE_URL}demo-minutes.svg`,
    text: 'Κύκλος γνωριμίας και παιχνίδια ονομάτων.',
    uploadedBy: id('Άρης'),
    createdAt: `${prevTue.date}T22:30:00Z`,
  })
  s.minutes.push({
    id: 'p-1',
    rehearsalId: prevThu.id,
    url: `${import.meta.env.BASE_URL}demo-minutes.svg`,
    text: 'Ζέσταμα με περπάτημα στον χώρο. Άσκηση εμπιστοσύνης σε ζευγάρια. Αυτοσχεδιασμός σε ομάδες των 4.',
    uploadedBy: id('Ερμής'),
    createdAt: `${prevThu.date}T22:30:00Z`,
  })
  s.minutes.push({
    id: 'p-2',
    rehearsalId: prevThu.id,
    url: `${import.meta.env.BASE_URL}demo-minutes.svg`,
    text: null,
    uploadedBy: id('Ερμής'),
    createdAt: `${prevThu.date}T22:31:00Z`,
  })
  return s
}
