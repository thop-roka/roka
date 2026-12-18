/**
 * Tests όλης της εφαρμογής με το memory repository (τα δεδομένα του demo), χωρίς βάση.
 * «Σήμερα» είναι Δευτέρα 11/1/2027, μέσα στην εξεταστική.
 * Στο demo: Τρίτη 9 ηθοποιά (λείπει 1), Πέμπτη 11 με 2 πορτοκαλί και γεμάτη εμψύχωση.
 */
import { QueryClient } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRepository } from '../data/memory/memoryRepository'
import { setStoredMember } from '../features/auth/session'
import { App } from './App'

const MONDAY = new Date(2027, 0, 11, 12)
const ZOI = 'm-6' // Ζωή: δεν έχει δηλώσει την Τρίτη, «Ίσως» στην καθαριότητα με σχόλιο

type Repo = ReturnType<typeof createMemoryRepository>

function setup({
  member = ZOI as string | null,
  signedIn = true,
  today = MONDAY,
  prepare = undefined as ((repo: Repo) => void) | undefined,
  keepStorage = false,
} = {}) {
  if (!keepStorage) localStorage.clear()
  window.location.hash = ''
  setStoredMember(member)
  const repository = createMemoryRepository({ today, signedIn })
  prepare?.(repository)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const { unmount } = render(<App repository={repository} today={today} queryClient={queryClient} />)
  return { repository, user: userEvent.setup(), unmount }
}

describe('σύνδεση', () => {
  it('ζητά κωδικό ομάδας και μετά όνομα', async () => {
    const { user } = setup({ member: null, signedIn: false })
    const code = await screen.findByLabelText('Κωδικός ομάδας')

    await user.type(code, 'λάθος')
    await user.click(screen.getByRole('button', { name: 'Είσοδος' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Λάθος κωδικός ομάδας.')

    await user.clear(code)
    await user.type(code, 'demo-roka')
    await user.click(screen.getByRole('button', { name: 'Είσοδος' }))
    await user.click(await screen.findByRole('button', { name: 'Ζωή' }))

    expect(await screen.findByText('Ηθοποιά — 9')).toBeInTheDocument()
    expect(localStorage.getItem('roka.memberId')).toBe(ZOI)
  })
})

describe('εβδομάδα', () => {
  it('ανοίγει στην Τρίτη και μετρά τον ηθοποιό που μπαίνει', async () => {
    const { user } = setup()
    expect(await screen.findByText('Ηθοποιά — 9')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Τρίτη 12\/1/ })).toHaveAttribute('aria-selected', 'true')

    await user.click(screen.getByRole('button', { name: 'Έρχομαι ως ηθοποιό' }))

    expect(await screen.findByText('Ηθοποιά — 10')).toBeInTheDocument()
    // Βέρα και Δανάη είναι πορτοκαλί, άρα οι σίγουροι είναι 8: φτάνουν μόνο αν έρθουν κι αυτές.
    expect(screen.getByText('Χρειάζονται 2 πορτοκαλί')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Γράψε σχόλιο' })).toHaveTextContent('Ζωή (εσύ)')
  })

  it('κλειδώνει την εμψύχωση όταν έχει 2 άτομα και δείχνει τους πορτοκαλί', async () => {
    const { user } = setup()
    await user.click(await screen.findByRole('tab', { name: /Πέμπτη 14\/1/ }))

    expect(await screen.findByText('Ηθοποιά — 11')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Μπαίνω στην εμψύχωση' })).toBeDisabled()
    expect(screen.getByText('Χρειάζεται 1 πορτοκαλί')).toBeInTheDocument()
    expect(screen.getByText(/2 άτομα είπαν Ναι και στις δύο/)).toBeInTheDocument()
  })

  it('διαγράφει πρόβα που δεν θα γίνει, με επιβεβαίωση, και την επαναφέρει', async () => {
    const { user } = setup()
    await user.click(await screen.findByRole('button', { name: 'Διαγραφή πρόβας' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Διαγραφή' }))

    expect(await screen.findByText('Δεν θα γίνει πρόβα αυτή τη μέρα.')).toBeInTheDocument()
    expect(screen.queryByText('Ηθοποιά — 9')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Επαναφορά πρόβας' }))
    expect(await screen.findByText('Ηθοποιά — 9')).toBeInTheDocument()
  })

  it('όταν διαγραφεί η Τρίτη, η Πέμπτη δεν έχει πια πορτοκαλί', async () => {
    const { user } = setup({
      prepare: (repo) => void repo.setRehearsalCancelled({ rehearsalId: 'r-2027-01-12', cancelled: true }),
    })
    await user.click(await screen.findByRole('tab', { name: /Πέμπτη 14\/1/ }))
    expect(await screen.findByText('Ηθοποιά — 11')).toBeInTheDocument()
    expect(screen.getByText('Γίνεται ✓')).toBeInTheDocument()
  })

  it('δεν δείχνει τη διαγραφή πρόβας στα υπόλοιπα άτομα', async () => {
    setup({ member: 'm-1' })
    expect(await screen.findByText('Ηθοποιά — 9')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Διαγραφή πρόβας' })).not.toBeInTheDocument()
  })

  it('δείχνει το «μόνο μία μέρα» μόνο στην εξεταστική', async () => {
    setup()
    expect(await screen.findByLabelText('Θα έρθω σε μία από τις δύο που δήλωσα')).not.toBeChecked()
  })

  it('κρύβει το «μόνο μία μέρα» εκτός εξεταστικής', async () => {
    setup({ today: new Date(2027, 2, 1, 12) })
    await screen.findByRole('tab', { name: /Τρίτη 2\/3/ })
    expect(screen.queryByLabelText('Θα έρθω σε μία από τις δύο που δήλωσα')).not.toBeInTheDocument()
  })

  it('καλύπτει την καθαριότητα με το δεύτερο «Ναι»', async () => {
    const { user } = setup()
    const box = await screen.findByRole('region', { name: 'Καθαριότητα' })
    expect(within(box).getByText('Λείπει 1')).toBeInTheDocument()

    await user.click(within(box).getByRole('button', { name: 'Μπαίνω στην καθαριότητα' }))

    expect(await within(box).findByText('2 ✓')).toBeInTheDocument()
  })

  it('αλλάζει το δικό του σχόλιο και διαβάζει των άλλων', async () => {
    const { user, repository } = setup()
    await user.click(await screen.findByRole('button', { name: 'Άλλαξε το σχόλιό σου' }))
    const note = screen.getByLabelText('Το σχόλιό σου')
    expect(note).toHaveValue('Αν σχολάσω νωρίς.')

    await user.clear(note)
    await user.type(note, 'Μόνο αν τελειώσει η εξέταση')
    await user.click(screen.getByRole('button', { name: 'Αποθήκευση' }))
    await screen.findByRole('button', { name: 'Άλλαξε το σχόλιό σου' })
    expect(repository.state.cleaning.find((c) => c.memberId === ZOI)?.comment).toBe(
      'Μόνο αν τελειώσει η εξέταση',
    )

    // Τα σχόλια των άλλων φαίνονται χωρίς να πατήσεις το όνομα.
    expect(screen.getByText(/Θα αργήσω 15′/)).toBeInTheDocument()
  })

  it('αφήνει όποιον μπει στην εμψύχωση να βάλει σημαιάκι', async () => {
    const { user } = setup()
    expect(await screen.findByText('Νέα θεατρικά εργαλεία')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '+ Σημαιάκι' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Μπαίνω στην εμψύχωση' }))
    await user.click(await screen.findByRole('button', { name: '+ Σημαιάκι' }))
    await user.type(screen.getByLabelText('Νέο σημαιάκι ή επιλογή από τη λίστα'), 'Μάσκες')
    await user.click(screen.getByRole('button', { name: 'Προσθήκη' }))

    expect(await screen.findByRole('button', { name: 'Αφαίρεση σημαιακιού Μάσκες' })).toBeInTheDocument()
  })
})

describe('μήνας', () => {
  it('δηλώνει μαζικά όσες πρόβες δεν έχει ήδη δηλώσει', async () => {
    const { user } = setup()
    await user.click(await screen.findByRole('link', { name: 'Μήνας' }))
    await user.click(await screen.findByRole('button', { name: 'Όλες' }))

    // 8 πρόβες στις 4 εβδομάδες, η Ζωή έχει ήδη «Ναι» στην Τρίτη 19/1.
    expect(await screen.findByText('Δηλώθηκαν 7 πρόβες.')).toBeInTheDocument()
  })
})

describe('μαρούλια', () => {
  // Το m-12 δεν έχει συμπληρώσει το μαρούλι που αφορά όλα τα άτομα.
  it('ρωτά στην είσοδο και προσθέτει νέο μαρούλι με έλεγχο του link', async () => {
    const { user } = setup({ member: 'm-12' })
    expect(await screen.findByText('Συμπλήρωσες τα μαρούλια;')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Δες τα' }))
    const sheet = await screen.findByRole('dialog', { name: 'Τα μαρούλια του Λευτέρη' })
    await user.click(within(sheet).getByRole('button', { name: 'Νέο μαρούλι' }))
    await user.type(within(sheet).getByLabelText('Τι είναι'), 'Δηλώσεις για το φεστιβάλ')
    await user.type(within(sheet).getByLabelText('Link'), 'example.org')
    await user.click(within(sheet).getByRole('button', { name: 'Προσθήκη' }))
    expect(within(sheet).getByText('Το link πρέπει να ξεκινά με https://')).toBeInTheDocument()

    await user.clear(within(sheet).getByLabelText('Link'))
    await user.type(within(sheet).getByLabelText('Link'), 'https://example.org/festival')
    await user.click(within(sheet).getByRole('button', { name: 'Προσθήκη' }))

    expect(await within(sheet).findByRole('link', { name: /Δηλώσεις για το φεστιβάλ/ })).toHaveAttribute(
      'href',
      'https://example.org/festival',
    )
  })

  it('ρωτά «Το συμπλήρωσα» μόνο όσα αφορούν όλα τα άτομα και κρύβει όσα έληξαν', async () => {
    const { user } = setup({
      member: 'm-12',
      prepare: (repo) =>
        repo.state.lettuces.push({
          id: 'l-old',
          name: 'Παλιά φόρμα',
          url: 'https://example.org/old',
          deadline: '2027-01-01',
          createdBy: null,
          forEveryone: true,
        }),
    })
    // Μόνο το l-1 αφορά όλα τα άτομα (το l-2 όχι, το l-old έληξε).
    expect(await screen.findByText('Σου λείπει 1.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Δες τα' }))
    const sheet = await screen.findByRole('dialog', { name: 'Τα μαρούλια του Λευτέρη' })
    await within(sheet).findByRole('link', { name: /Ψηφοφορία για το νέο έργο/ })
    expect(within(sheet).getAllByRole('checkbox', { name: 'Το συμπλήρωσα' })).toHaveLength(1)
    expect(within(sheet).queryByRole('link', { name: /Παλιά φόρμα/ })).not.toBeInTheDocument()
    // Αρχειοθέτηση μόνο για όσα άτομα επιτρέπεται.
    expect(within(sheet).queryByRole('button', { name: 'Αρχειοθέτηση' })).not.toBeInTheDocument()
  })

  it('η Ζωή μπορεί να αρχειοθετήσει', async () => {
    const { user } = setup()
    await user.click(await screen.findByRole('button', { name: /^Μαρούλια/ }))
    const sheet = await screen.findByRole('dialog', { name: 'Τα μαρούλια του Λευτέρη' })
    await within(sheet).findByRole('link', { name: /Ψηφοφορία για το νέο έργο/ })
    expect(within(sheet).getAllByRole('button', { name: 'Αρχειοθέτηση' })).toHaveLength(2)
  })
})

describe('πρόβες που πέρασαν', () => {
  it('δεν εμφανίζει την Τρίτη όταν είναι ήδη Τετάρτη', async () => {
    setup({ today: new Date(2027, 0, 13, 12) })
    expect(await screen.findByRole('tab', { name: /Πέμπτη 14\/1/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('tab', { name: /Τρίτη 12\/1/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Προηγούμενη εβδομάδα' })).toBeDisabled()
  })
})

// Στο jsdom δεν υπάρχει canvas: η «συμπίεση» επιστρέφει το ίδιο αρχείο.
vi.mock('browser-image-compression', () => ({ default: async (file: File) => file }))

describe('πρακτικά', () => {
  it('ανοίγει τα πρακτικά από link του Discord', async () => {
    setup({ prepare: () => void (window.location.hash = '#/?m=r-2027-01-05') })
    expect(await screen.findByRole('dialog', { name: 'Τα πρακτικά του Δημήτρη' })).toBeInTheDocument()
    await waitFor(() => expect(window.location.hash).not.toContain('m='))
  })

  it('ανεβάζει όλες τις σελίδες μαζί, με τη σειρά, στην τελευταία πρόβα', async () => {
    // Το Vitest δεν διαβάζει Blob του jsdom: το προσωρινό link της φωτογραφίας είναι σταθερό.
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test')
    const { user, repository } = setup({ today: new Date(2027, 0, 13, 12) })
    await user.click(await screen.findByRole('button', { name: 'Τα πρακτικά του Δημήτρη' }))
    const drawer = await screen.findByRole('dialog', { name: 'Τα πρακτικά του Δημήτρη' })
    expect(within(drawer).getByText('Ανέβασε πρακτικά για Τρίτη 12 Ιανουαρίου')).toBeInTheDocument()

    const page = (name: string) => new File(['x'], name, { type: 'image/jpeg' })
    await user.upload(within(drawer).getByLabelText('Φωτογραφίες πρακτικών'), [page('1.jpg'), page('2.jpg')])
    await user.type(within(drawer).getByLabelText('Σημείωση (προαιρετικά)'), 'Κύκλος')
    await user.click(within(drawer).getByRole('button', { name: 'Ανέβασμα' }))

    expect(await screen.findByText('Τα πρακτικά ανέβηκαν. Ευχαριστούμε!')).toBeInTheDocument()
    const uploaded = repository.state.minutes.filter((m) => m.rehearsalId === 'r-2027-01-12')
    expect(uploaded.map((m) => m.text)).toEqual(['Κύκλος', null])
  })
})

describe('ο Δημήτρης ρωτά για τα πρακτικά', () => {
  // Η προηγούμενη πρόβα είναι η Πέμπτη 7/1· της δίνουμε πρακτικά, και ο Ερμής είχε έρθει.
  const withMinutes = (repo: Repo) => {
    const thu = repo.state.rehearsals.find((r) => r.date === '2027-01-07')!
    repo.state.minutes.push({
      id: 'p-test',
      rehearsalId: thu.id,
      url: 'demo-minutes.svg',
      text: null,
      uploadedBy: null,
      createdAt: '2027-01-07T22:00:00Z',
    })
    repo.state.participations.push({
      rehearsalId: thu.id,
      memberId: 'm-5',
      role: 'actor',
      status: 'yes',
      comment: null,
      updatedAt: '2027-01-07T10:00:00Z',
    })
  }

  it('ρωτά όποιον έλειπε και ανοίγει τα πρακτικά εκείνης της πρόβας', async () => {
    const { user } = setup({ prepare: withMinutes })
    const bubble = await screen.findByRole('status', { name: 'Πρακτικά' })
    expect(within(bubble).getByText('Έχεις διαβάσει τα πρακτικά;')).toBeInTheDocument()
    await user.click(within(bubble).getByRole('button', { name: 'Δες τα' }))
    expect(await screen.findByRole('dialog', { name: 'Τα πρακτικά του Δημήτρη' })).toBeInTheDocument()
    expect(screen.queryByRole('status', { name: 'Πρακτικά' })).not.toBeInTheDocument()
  })

  it('ρωτά μόνο την πρώτη φορά, όχι σε κάθε είσοδο', async () => {
    const first = setup({ prepare: withMinutes })
    expect(await screen.findByRole('status', { name: 'Πρακτικά' })).toBeInTheDocument()
    const asked = localStorage.getItem('roka.minutesAsked.m-6')
    expect(asked).toBeTruthy()
    first.unmount()

    setup({ prepare: withMinutes, keepStorage: true })
    expect(await screen.findByText('Ηθοποιά — 9')).toBeInTheDocument()
    expect(screen.queryByRole('status', { name: 'Πρακτικά' })).not.toBeInTheDocument()
  })

  it('ρωτά από την επόμενη μέρα της πρόβας', async () => {
    // Παρασκευή 8/1: η Ζωή έλειπε την Πέμπτη 7/1 και τα πρακτικά ανέβηκαν το βράδυ.
    setup({ today: new Date(2027, 0, 8, 12), prepare: withMinutes })
    expect(await screen.findByRole('status', { name: 'Πρακτικά' })).toBeInTheDocument()
  })

  it('δεν ρωτά την ίδια μέρα της πρόβας για τα πρακτικά της', async () => {
    setup({ today: new Date(2027, 0, 7, 23), prepare: withMinutes })
    expect(await screen.findByRole('tab', { name: /Πέμπτη 7\/1/ })).toBeInTheDocument()
    expect(screen.queryByRole('status', { name: 'Πρακτικά' })).not.toBeInTheDocument()
  })

  it('δεν ρωτά όποιον ήταν στην πρόβα', async () => {
    setup({ member: 'm-5', prepare: withMinutes })
    expect(await screen.findByText('Ηθοποιά — 9')).toBeInTheDocument()
    expect(screen.queryByText('Έχεις διαβάσει τα πρακτικά;')).not.toBeInTheDocument()
  })

  it('δεν ρωτά αν δεν έχουν ανέβει πρακτικά', async () => {
    setup()
    expect(await screen.findByText('Ηθοποιά — 9')).toBeInTheDocument()
    expect(screen.queryByText('Έχεις διαβάσει τα πρακτικά;')).not.toBeInTheDocument()
  })
})

describe('παλιά πρακτικά', () => {
  // Στο demo: πρακτικά την Τρίτη 29/12 (1 σελίδα) και την Πέμπτη 31/12 (2 σελίδες).
  async function openDrawer(user: ReturnType<typeof userEvent.setup>) {
    await user.click(await screen.findByRole('button', { name: 'Τα πρακτικά του Δημήτρη' }))
    return screen.findByRole('dialog', { name: 'Τα πρακτικά του Δημήτρη' })
  }

  it('ξεκινά από τα πιο πρόσφατα και πηγαίνει σε παλιότερα με τα βελάκια', async () => {
    const { user } = setup()
    const drawer = await openDrawer(user)
    const picker = await within(drawer).findByRole('combobox', { name: 'Πρακτικά πρόβας' })
    expect(within(picker).getByRole('option', { selected: true })).toHaveTextContent('Πέμπτη 31 Δεκεμβρίου')
    expect(within(drawer).getByRole('button', { name: 'Νεότερα πρακτικά' })).toBeDisabled()

    await user.click(within(drawer).getByRole('button', { name: 'Παλαιότερα πρακτικά' }))
    expect(within(picker).getByRole('option', { selected: true })).toHaveTextContent('Τρίτη 29 Δεκεμβρίου')
    expect(await within(drawer).findByText('Κύκλος γνωριμίας και παιχνίδια ονομάτων.')).toBeInTheDocument()
    expect(within(drawer).getByRole('button', { name: 'Παλαιότερα πρακτικά' })).toBeDisabled()
  })

  it('ανοίγει τη σελίδα σε όλη την οθόνη και αλλάζει σελίδα', async () => {
    const { user } = setup()
    const drawer = await openDrawer(user)
    await user.click(
      await within(drawer).findByRole('button', { name: 'Άνοιγμα σελίδας 1 σε όλη την οθόνη' }),
    )
    const viewer = await screen.findByRole('dialog', { name: /Σελίδα 1 από 2/ })
    expect(within(viewer).getByRole('img', { name: 'Σελίδα 1 των πρακτικών' })).toBeInTheDocument()
    expect(within(viewer).getByRole('button', { name: 'Προηγούμενη σελίδα' })).toBeDisabled()

    await user.click(within(viewer).getByRole('button', { name: 'Επόμενη σελίδα' }))
    expect(viewer).toHaveAccessibleName(/Σελίδα 2 από 2/)
    await user.click(within(viewer).getByRole('button', { name: 'Μεγέθυνση' }))
    expect(within(viewer).getByRole('button', { name: 'Σμίκρυνση' })).toBeInTheDocument()

    await user.click(within(viewer).getByRole('button', { name: 'Κλείσιμο φωτογραφίας' }))
    expect(screen.queryByRole('dialog', { name: /Σελίδα 2 από 2/ })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Τα πρακτικά του Δημήτρη' })).toBeInTheDocument()
  })

  it('σβήνει σελίδα μόνο αφού ρωτήσει', async () => {
    const { user, repository } = setup()
    const drawer = await openDrawer(user)
    const trash = await within(drawer).findByRole('button', { name: 'Διαγραφή σελίδας 1' })

    await user.click(trash)
    let ask = await screen.findByRole('alertdialog', { name: 'Διαγραφή σελίδας;' })
    expect(ask).toHaveTextContent('Είσαι σίγουρο;')
    await user.click(within(ask).getByRole('button', { name: 'Άκυρο' }))
    expect(repository.state.minutes.some((m) => m.id === 'p-1')).toBe(true)

    await user.click(trash)
    ask = await screen.findByRole('alertdialog', { name: 'Διαγραφή σελίδας;' })
    await user.click(within(ask).getByRole('button', { name: 'Ναι, διαγραφή' }))
    expect(await screen.findByText('Η σελίδα 1 διαγράφηκε.')).toBeInTheDocument()
    expect(repository.state.minutes.some((m) => m.id === 'p-1')).toBe(false)
  })

  it('ανοίγει από το Ιστορικό (μόνο με το link, δεν είναι στις καρτέλες) τα πρακτικά της πρόβας', async () => {
    const { user } = setup()
    expect(await screen.findByRole('link', { name: 'Μήνας' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Ιστορικό' })).not.toBeInTheDocument()
    window.location.hash = '#/history'
    await user.click(await screen.findByRole('button', { name: /^Πρακτικά .*29\/12/ }))
    const drawer = await screen.findByRole('dialog', { name: 'Τα πρακτικά του Δημήτρη' })
    const picker = await within(drawer).findByRole('combobox', { name: 'Πρακτικά πρόβας' })
    expect(within(picker).getByRole('option', { selected: true })).toHaveTextContent('Τρίτη 29 Δεκεμβρίου')
  })
})

describe('εμφάνιση', () => {
  afterEach(() => document.documentElement.removeAttribute('style'))

  it('ο συντονιστής αλλάζει χρώματα και τα αποθηκεύει για όλους', async () => {
    const { user, repository } = setup() // η Ζωή είναι συντονίστρια στο demo
    await user.click(await screen.findByRole('button', { name: '🎨 Εμφάνιση' }))
    const panel = await screen.findByRole('dialog', { name: 'Εμφάνιση' })

    await user.click(within(panel).getByRole('button', { name: /Θάλασσα/ }))
    expect(document.documentElement.style.getPropertyValue('--color-leaf')).toBe('#1f6fa8')
    expect(repository.state.theme.colors).toEqual({})

    await user.click(within(panel).getByRole('button', { name: 'Αποθήκευση για όλους' }))
    expect(await screen.findByText('Αποθηκεύτηκε. Το βλέπουν όλοι.')).toBeInTheDocument()
    expect(repository.state.theme.colors.leaf).toBe('#1f6fa8')
    expect(screen.queryByRole('dialog', { name: 'Εμφάνιση' })).not.toBeInTheDocument()
    expect(document.documentElement.style.getPropertyValue('--color-leaf')).toBe('#1f6fa8')
  })

  it('η ακύρωση γυρίζει στο αποθηκευμένο θέμα', async () => {
    const { user } = setup()
    await user.click(await screen.findByRole('button', { name: '🎨 Εμφάνιση' }))
    const panel = await screen.findByRole('dialog', { name: 'Εμφάνιση' })
    await user.click(within(panel).getByRole('button', { name: /Τερακότα/ }))
    expect(document.documentElement.style.getPropertyValue('--color-leaf')).toBe('#a8482a')
    await user.click(within(panel).getByRole('button', { name: 'Ακύρωση' }))
    expect(document.documentElement.style.getPropertyValue('--color-leaf')).toBe('')
  })

  it('τα άλλα μέλη δεν βλέπουν την «Εμφάνιση»', async () => {
    setup({ member: 'm-1' })
    expect(await screen.findByRole('link', { name: 'Οδηγός χρήσης' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '🎨 Εμφάνιση' })).not.toBeInTheDocument()
  })
})
