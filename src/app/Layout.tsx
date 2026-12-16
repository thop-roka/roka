/**
 * Το πλαίσιο κάθε οθόνης:
 * πάνω αριστερά τα πρακτικά, στη μέση «Ρόκα» και το όνομα, πάνω δεξιά τα μαρούλια.
 * Από κάτω η επιλογή Εβδομάδα / Μήνας / Ιστορικό.
 */
import clsx from 'clsx'
import { useState, type ReactNode } from 'react'
import { NavLink } from 'react-router'
import { config } from '../config'
import { useLettuces, useMembers } from '../data/hooks'
import { genitive } from '../domain/greek'
import { LefterisBubble } from '../features/lettuces/LefterisBubble'
import { LettuceSheet, pendingCount } from '../features/lettuces/LettuceSheet'
import { MinutesDrawer } from '../features/minutes/MinutesDrawer'
import { OpenMinutesProvider } from '../features/minutes/openMinutes'
import { RoundIconButton } from '../ui/components'
import { LettuceArt, RokaLogo } from '../ui/art'
import { publicUrl } from '../ui/photos'
import { MinutesIcon } from '../ui/icons'

const TABS = [
  { to: '/', label: 'Εβδομάδα' },
  { to: '/month', label: 'Μήνας' },
  { to: '/history', label: 'Ιστορικό' },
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
  const [lettucesOpen, setLettucesOpen] = useState(false)
  const [minutesOpen, setMinutesOpen] = useState(false)
  const [minutesFor, setMinutesFor] = useState<string | undefined>()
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
        <div className="flex min-w-0 flex-1 flex-col items-center leading-tight">
          <h1 className="m-0 flex items-center gap-1.5 text-xl font-black tracking-tight">
            <RokaLogo size={30} />
            {config.appName}
          </h1>
          <button
            type="button"
            onClick={onSwitchMember}
            aria-label={`Είσαι ${me?.name ?? ''}. Αλλαγή ατόμου`}
            className="max-w-full truncate text-[13px] font-semibold text-ink-2 underline decoration-dotted"
          >
            {me?.name ?? '…'}
          </button>
        </div>
        <RoundIconButton
          aria-label={pending ? `Μαρούλια: ${pending} για συμπλήρωση` : 'Μαρούλια'}
          onClick={() => setLettucesOpen(true)}
        >
          <LettuceArt size={30} />
          {pending > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-warn px-1 text-[11px] font-extrabold text-white">
              {pending}
            </span>
          )}
        </RoundIconButton>
      </header>

      <nav
        aria-label="Προβολή"
        className="mx-auto mb-5 grid w-full max-w-[270px] grid-cols-3 gap-0.5 rounded-full bg-[#e3e9e5] p-[3px]"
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

      {/* Το περιεχόμενο κάτω από κεφαλίδα και καρτέλες: λίγο μικρότερο και με αέρα αριστερά/δεξιά. */}
      <main className="flex-1 px-5 [zoom:0.88]">
        <OpenMinutesProvider open={openMinutes}>{children}</OpenMinutesProvider>
      </main>

      <footer className="pt-8 text-center">
        <a href={publicUrl('guide/index.html')} className="text-[13px] font-semibold text-muted underline">
          Οδηγός χρήσης
        </a>
      </footer>

      <LefterisBubble meId={meId} onOpen={() => setLettucesOpen(true)} />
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
