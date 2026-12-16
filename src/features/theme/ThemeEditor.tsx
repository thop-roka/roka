/**
 * «Εμφάνιση»: ο συντονιστής αλλάζει χρώματα, γραμματοσειρά και γωνίες, χωρίς κώδικα.
 * Το πάνελ κάθεται στο κάτω μέρος και η σελίδα από πάνω αλλάζει αμέσως, για να βλέπει το αποτέλεσμα.
 * Οι άλλοι το βλέπουν μόλις πατηθεί «Αποθήκευση για όλους».
 */
import clsx from 'clsx'
import { useState } from 'react'
import { useSaveTheme, useTheme } from '../../data/hooks'
import {
  INITIAL_FONT,
  INITIAL_THEME,
  sameTheme,
  THEME_COLORS,
  THEME_FONTS,
  THEME_PRESETS,
  themeWarnings,
  type Theme,
  type ThemeColorKey,
} from '../../domain/theme'
import { GhostButton, PrimaryButton } from '../../ui/components'
import { ChevronLeftIcon } from '../../ui/icons'
import { errorMessage, useToast } from '../../ui/toast'

const ROUNDNESS = [
  { value: 0, label: 'Τετράγωνες' },
  { value: 0.5, label: 'Λίγο' },
  { value: 1, label: 'Κανονικές' },
  { value: 1.5, label: 'Πολύ' },
  { value: 2, label: 'Στρογγυλές' },
]

export function ThemeEditor({
  draft,
  onChange,
  onClose,
  meId,
}: {
  draft: Theme
  onChange: (theme: Theme) => void
  onClose: () => void
  meId: string
}) {
  const saved = useTheme().data ?? INITIAL_THEME
  const save = useSaveTheme()
  const toast = useToast()
  const [minimized, setMinimized] = useState(false)
  const changed = !sameTheme(draft, saved)
  const warnings = themeWarnings(draft)

  const colorOf = (key: ThemeColorKey) =>
    draft.colors[key] ?? THEME_COLORS.find((c) => c.key === key)!.initial
  const setColor = (key: ThemeColorKey, value: string | undefined) => {
    const colors = { ...draft.colors }
    if (value === undefined) delete colors[key]
    else colors[key] = value.toLowerCase()
    onChange({ ...draft, colors })
  }

  async function saveForEveryone() {
    try {
      await save.mutateAsync({ theme: draft, memberId: meId })
      toast('Αποθηκεύτηκε. Το βλέπουν όλοι.')
      onClose()
    } catch (e) {
      toast(errorMessage(e))
    }
  }

  return (
    <section
      role="dialog"
      aria-label="Εμφάνιση"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-h-[58dvh] max-w-xl flex-col rounded-t-3xl border border-line bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.18)]"
    >
      <div className="flex items-center gap-2 border-b border-line-2 px-4 py-2.5">
        <h2 className="m-0 flex-1 text-lg font-extrabold">Εμφάνιση</h2>
        <button
          type="button"
          onClick={() => setMinimized((m) => !m)}
          aria-expanded={!minimized}
          className="flex min-h-9 items-center gap-1 rounded-full bg-chip px-3 text-[13px] font-bold"
        >
          <ChevronLeftIcon size={16} className={minimized ? 'rotate-90' : '-rotate-90'} />
          {minimized ? 'Άνοιγμα' : 'Μάζεμα'}
        </button>
      </div>

      {!minimized && (
        <div className="flex flex-col gap-5 overflow-y-auto px-4 pt-3 pb-4">
          <p className="m-0 text-[13px] text-ink-2">
            Οι αλλαγές φαίνονται αμέσως σε σένα. Οι άλλοι τις βλέπουν όταν πατήσεις{' '}
            <b>Αποθήκευση για όλους</b>.
          </p>

          <section className="flex flex-col gap-2">
            <h3 className="m-0 text-[15px] font-extrabold">Έτοιμα θέματα</h3>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {THEME_PRESETS.map((p) => {
                const active = sameTheme(draft, p.theme)
                return (
                  <button
                    key={p.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChange({ ...p.theme, colors: { ...p.theme.colors } })}
                    className={clsx(
                      'flex flex-none flex-col items-center gap-1.5 rounded-2xl border-2 bg-white px-3 py-2 text-[13px] font-bold',
                      active ? 'border-ink' : 'border-line',
                    )}
                  >
                    <span className="flex" aria-hidden="true">
                      {(['leaf', 'ground', 'ink'] as const).map((k) => (
                        <span
                          key={k}
                          className="-ml-1 h-6 w-6 rounded-full border-2 border-white first:ml-0"
                          style={{
                            background: p.theme.colors[k] ?? THEME_COLORS.find((c) => c.key === k)!.initial,
                          }}
                        />
                      ))}
                    </span>
                    {p.name}
                  </button>
                )
              })}
            </div>
          </section>

          <section className="flex flex-col gap-1">
            <h3 className="m-0 text-[15px] font-extrabold">Χρώματα</h3>
            <p className="m-0 text-[13px] text-muted">Πάτα τον κύκλο για να διαλέξεις χρώμα.</p>
            <ul className="m-0 flex list-none flex-col p-0">
              {THEME_COLORS.map((c) => {
                const value = colorOf(c.key)
                const isChanged = value.toLowerCase() !== c.initial
                return (
                  <li
                    key={c.key}
                    className="flex items-center gap-3 border-b border-line-2 py-2 last:border-0"
                  >
                    <label className="relative h-11 w-11 flex-none cursor-pointer">
                      <span
                        className="absolute inset-0 rounded-full border border-control shadow-inner"
                        style={{ background: value }}
                      />
                      <input
                        type="color"
                        aria-label={c.label}
                        value={value}
                        onChange={(e) => setColor(c.key, e.target.value)}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>
                    <span className="flex min-w-0 flex-1 flex-col leading-tight">
                      <span className="text-[15px] font-bold">{c.label}</span>
                      <span className="text-xs text-muted">{c.hint}</span>
                    </span>
                    {isChanged && (
                      <button
                        type="button"
                        onClick={() => setColor(c.key, undefined)}
                        aria-label={`${c.label}: πίσω στο αρχικό`}
                        className="min-h-9 rounded-full bg-chip px-3 text-xs font-bold"
                      >
                        Αρχικό
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <label htmlFor="theme-font" className="text-[15px] font-extrabold">
              Γραμματοσειρά
            </label>
            <select
              id="theme-font"
              value={draft.font ?? INITIAL_FONT}
              onChange={(e) => onChange({ ...draft, font: e.target.value })}
              className="min-h-11 rounded-xl border border-control bg-white px-3 text-[15px]"
            >
              {Object.keys(THEME_FONTS).map((f) => (
                <option key={f} value={f}>
                  {f === INITIAL_FONT ? `${f} (αρχική)` : f}
                </option>
              ))}
            </select>
            <p className="m-0 rounded-xl bg-ground px-3 py-2 text-[15px]">
              Ρόκα της ΘΟΠ · <b>Πρόβα Τρίτη 20:00</b>
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="m-0 text-[15px] font-extrabold">Γωνίες</h3>
            <div role="radiogroup" aria-label="Γωνίες" className="grid grid-cols-5 gap-1.5">
              {ROUNDNESS.map((r) => {
                const active = (draft.radius ?? 1) === r.value
                return (
                  <button
                    key={r.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onChange({ ...draft, radius: r.value })}
                    className={clsx(
                      'flex flex-col items-center gap-1 border-2 px-1 py-2 text-[11px] font-bold',
                      active ? 'border-ink bg-white' : 'border-line bg-ground',
                    )}
                    style={{ borderRadius: `${r.value * 0.75}rem` }}
                  >
                    {r.label}
                  </button>
                )
              })}
            </div>
          </section>

          {warnings.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-1 rounded-2xl bg-warn-soft p-3 text-[13px] font-semibold text-warn">
              {warnings.map((w) => (
                <li key={w}>⚠ {w}</li>
              ))}
            </ul>
          )}

          <GhostButton onClick={() => onChange(INITIAL_THEME)} disabled={sameTheme(draft, INITIAL_THEME)}>
            Όλα στα αρχικά
          </GhostButton>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 border-t border-line-2 px-4 pt-2.5 pb-[max(env(safe-area-inset-bottom),12px)]">
        <GhostButton onClick={onClose}>{changed ? 'Ακύρωση' : 'Κλείσιμο'}</GhostButton>
        <PrimaryButton onClick={saveForEveryone} disabled={!changed || save.isPending}>
          {save.isPending ? 'Αποθήκευση…' : 'Αποθήκευση για όλους'}
        </PrimaryButton>
      </div>
    </section>
  )
}
