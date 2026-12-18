/**
 * Το πλαίσιο κάθε οθόνης:
 * πάνω αριστερά τα πρακτικά, στη μέση «Ρόκα», πάνω δεξιά τα μαρούλια. Το όνομα είναι κάτω, στο footer.
 * Από κάτω η επιλογή Εβδομάδα / Μήνας.
 */
import clsx from 'clsx'
import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useSearchParams } from 'react-router'
import { config } from '../config'
import { useLettuces, useMembers, useTheme } from '../data/hooks'
import { INITIAL_THEME, type Theme } from '../domain/theme'
import { genitive } from '../domain/greek'
import { LefterisBubble } from '../features/lettuces/LefterisBubble'
import { LettuceSheet, pendingCount } from '../features/lettuces/LettuceSheet'
import { DimitrisBubble } from '../features/minutes/DimitrisBubble'
import { MinutesDrawer } from '../features/minutes/MinutesDrawer'
import { OpenMinutesProvider } from '../features/minutes/openMinutes'
import { ThemeEditor } from '../features/theme/ThemeEditor'
import { useApplyTheme } from '../features/theme/useApplyTheme'
import { RoundIconButton } from '../ui/components'
import { LettuceArt, RokaWordmark } from '../ui/art'
import { publicUrl } from '../ui/photos'
import { MinutesIcon } from '../ui/icons'
import { WigglingVegetable } from '../ui/vegetables'

const TABS = [
  { to: '/', label: 'Εβδομάδα' },
  { to: '/month', label: 'Μήνας' },
]

export function Layout({
  meId,
  onSwitchMember,
  children,
}: {
  meId: string
  onSwitchMember: () => void
  children: ReactNode
}) {
  // Link από το Discord (…#/?m=<πρόβα>): ανοίγει κατευθείαν τα πρακτικά εκείνης της πρόβας.
  const [params, setParams] = useSearchParams()
  const [linkedMinutes] = useState(() => params.get('m') ?? undefined)
  const [lettucesOpen, setLettucesOpen] = useState(false)
  const [minutesOpen, setMinutesOpen] = useState(!!linkedMinutes)
  const [minutesFor, setMinutesFor] = useState<string | undefined>(linkedMinutes)
  useEffect(() => {
    if (linkedMinutes)
      setParams(
        (p) => {
          p.delete('m')
          return p
        },
        { replace: true },
      )
  }, [linkedMinutes, setParams])
  // Όσο είναι ανοιχτή η «Εμφάνιση», η σελίδα δείχνει το πρόχειρο θέμα.
  const [themeDraft, setThemeDraft] = useState<Theme | null>(null)
  const savedTheme = useTheme().data
  useApplyTheme(themeDraft)
  const openMinutes = (rehearsalId?: string) => {
    setMinutesFor(rehearsalId)
    setMinutesOpen(true)
  }
  const members = useMembers()
  const lettuces = useLettuces()
  const me = members.data?.find((m) => m.id === meId)
  const pending = pendingCount(lettuces.data, meId)

  return (
    // Φαρδιά περιθώρια γύρω γύρω: χώρος για γραφιστικά και πιο «ανάλαφρη» σελίδα.
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-[max(env(safe-area-inset-top),16px)] pb-[max(env(safe-area-inset-bottom),28px)]">
      <header className="flex items-center gap-2.5 pb-4">
        <RoundIconButton
          aria-label={`Τα πρακτικά του ${genitive(config.minutesOwner)}`}
          onClick={() => openMinutes()}
        >
          <MinutesIcon />
        </RoundIconButton>
        <h1 className="m-0 flex min-w-0 flex-1 justify-center">
          <RokaWordmark height={56} />
        </h1>
        <RoundIconButton
          aria-label={pending ? `Μαρούλια: ${pending} για συμπλήρωση` : 'Μαρούλια'}
          onClick={() => setLettucesOpen(true)}
        >
          <LettuceArt size={42} />
          {pending > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-warn px-1 text-[11px] font-extrabold text-white">
              {pending}
            </span>
          )}
        </RoundIconButton>
      </header>

      <div className="mb-5 flex items-center justify-center gap-4">
        <WigglingVegetable name="carrot" height={44} />
        <nav
          aria-label="Προβολή"
          className="grid w-full max-w-[200px] grid-cols-2 gap-0.5 rounded-full bg-track p-[3px]"
        >
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end
              className={({ isActive }) =>
                clsx(
                  'flex min-h-8 items-center justify-center rounded-full text-[13px] font-bold no-underline',
                  isActive ? 'bg-ink text-white' : 'text-ink',
                )
              }
            >
              {t.label}
            </NavLink>
          ))}
        </nav>
        <WigglingVegetable name="tomato" height={38} delay={1.7} />
      </div>

      {/* Το περιεχόμενο κάτω από κεφαλίδα και καρτέλες: λίγο μικρότερο και με αέρα αριστερά/δεξιά. */}
      <main className="flex-1 px-5 [zoom:0.88]">
        <OpenMinutesProvider open={openMinutes}>{children}</OpenMinutesProvider>
      </main>

      <WigglingVegetable name="beetroot" height={76} delay={0.8} className="mx-auto mt-8" />
      <footer className="flex flex-wrap justify-center gap-x-4 gap-y-2 pt-4">
        {/* Το όνομα κάτω, για να μην πιάνει χώρο στην κεφαλίδα. */}
        <button
          type="button"
          onClick={onSwitchMember}
          aria-label={`Είσαι ${me?.name ?? ''}. Αλλαγή ατόμου`}
          className="max-w-[60%] truncate text-[13px] font-semibold text-muted underline"
        >
          {me?.name ?? '…'} · αλλαγή
        </button>
        <a href={publicUrl('guide/index.html')} className="text-[13px] font-semibold text-muted underline">
          Οδηγός χρήσης
        </a>
        {me?.isCoordinator && (
          <button
            type="button"
            onClick={() => setThemeDraft(savedTheme ?? INITIAL_THEME)}
            className="text-[13px] font-semibold text-muted underline"
          >
            🎨 Εμφάνιση
          </button>
        )}
      </footer>
      {/* Χώρος ώστε το πάνελ «Εμφάνιση» να μην κρύβει το τέλος της σελίδας. */}
      {themeDraft && <div className="h-[58dvh]" aria-hidden="true" />}

      <LefterisBubble meId={meId} onOpen={() => setLettucesOpen(true)} />
      <DimitrisBubble meId={meId} onOpen={openMinutes} />
      {themeDraft && (
        <ThemeEditor
          draft={themeDraft}
          onChange={setThemeDraft}
          onClose={() => setThemeDraft(null)}
          meId={meId}
        />
      )}
      <LettuceSheet open={lettucesOpen} onOpenChange={setLettucesOpen} meId={meId} />
      <MinutesDrawer
        open={minutesOpen}
        onOpenChange={setMinutesOpen}
        meId={meId}
        rehearsalId={minutesFor}
        onSelect={setMinutesFor}
      />
    </div>
  )
}
