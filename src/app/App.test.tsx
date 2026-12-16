/**
 * Tests όλης της εφαρμογής με το memory repository (τα δεδομένα του demo), χωρίς βάση.
 * «Σήμερα» είναι Δευτέρα 11/1/2027, μέσα στην εξεταστική.
 * Στο demo: Τρίτη 9 ηθοποιοί (λείπει 1), Πέμπτη 11 με 2 πορτοκαλί και γεμάτη εμψύχωση.
 */
import { QueryClient } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRepository } from '../data/memory/memoryRepository'
import { setStoredMember } from '../features/auth/session'
import { App } from './App'

const MONDAY = new Date(2027, 0, 11, 12)
const ZOI = 'm-6' // Ζωή: δεν έχει δηλώσει την Τρίτη, «Ίσως» στην καθαριότητα με σχόλιο

function setup({ member = ZOI as string | null, signedIn = true, today = MONDAY } = {}) {
  localStorage.clear()
  window.location.hash = ''
  setStoredMember(member)
  const repository = createMemoryRepository({ today, signedIn })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<App repository={repository} today={today} queryClient={queryClient} />)
  return { repository, user: userEvent.setup() }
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

    expect(await screen.findByText('Ηθοποιοί — 9')).toBeInTheDocument()
    expect(localStorage.getItem('roka.memberId')).toBe(ZOI)
  })
})

describe('εβδομάδα', () => {
  it('ανοίγει στην Τρίτη και μετρά τον ηθοποιό που μπαίνει', async () => {
    const { user } = setup()
    expect(await screen.findByText('Ηθοποιοί — 9')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Τρίτη 12\/1/ })).toHaveAttribute('aria-selected', 'true')

    await user.click(screen.getByRole('button', { name: 'Έρχομαι ως ηθοποιός' }))

    expect(await screen.findByText('Ηθοποιοί — 10')).toBeInTheDocument()
    // Βέρα και Δανάη είναι πορτοκαλί, άρα οι σίγουροι είναι 8: φτάνουν μόνο αν έρθουν κι αυτές.
    expect(screen.getByText('10 με τους πορτοκαλί')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Γράψε σχόλιο' })).toHaveTextContent('Ζωή (εσύ)')
  })

  it('κλειδώνει την εμψύχωση όταν έχει 2 άτομα και δείχνει τους πορτοκαλί', async () => {
    const { user } = setup()
    await user.click(await screen.findByRole('tab', { name: /Πέμπτη 14\/1/ }))

    expect(await screen.findByText('Ηθοποιοί — 11')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Μπαίνω στην εμψύχωση' })).toBeDisabled()
    expect(screen.getByText('11 με τους πορτοκαλί')).toBeInTheDocument()
    expect(screen.getByText(/2 άτομα είπαν Ναι και στις δύο/)).toBeInTheDocument()
  })

  it('δείχνει το «μόνο μία μέρα» μόνο στην εξεταστική', async () => {
    setup()
    expect(await screen.findByLabelText('Αυτή την εβδομάδα έρχομαι μόνο μία μέρα')).not.toBeChecked()
  })

  it('κρύβει το «μόνο μία μέρα» εκτός εξεταστικής', async () => {
    setup({ today: new Date(2027, 2, 1, 12) })
    await screen.findByRole('tab', { name: /Τρίτη 2\/3/ })
    expect(screen.queryByLabelText('Αυτή την εβδομάδα έρχομαι μόνο μία μέρα')).not.toBeInTheDocument()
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

    await user.click(screen.getByRole('button', { name: 'Σχόλιο από Γαλάτεια' }))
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
  it('ρωτά στην είσοδο και προσθέτει νέο μαρούλι με έλεγχο του link', async () => {
    const { user } = setup()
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
