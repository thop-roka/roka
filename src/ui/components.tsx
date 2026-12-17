/** Μικρά κοινά components. Η εμφάνιση ζει εδώ και στο index.css, όχι στη λογική. */
import * as Dialog from '@radix-ui/react-dialog'
import clsx from 'clsx'
import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { ArrowLeftIcon, CheckIcon, CloseIcon, CommentPlusIcon, InfoIcon } from './icons'

// ---------------------------------------------------------------- Badge

export type Tone = 'ok' | 'maybe' | 'warn' | 'neutral'

const toneClass: Record<Tone, string> = {
  ok: 'bg-leaf-soft text-leaf-ink',
  maybe: 'bg-orange-soft text-orange-ink',
  warn: 'bg-warn-soft text-warn',
  neutral: 'bg-chip text-ink-2',
}

export const toneDot: Record<Tone, string> = {
  ok: 'bg-leaf',
  maybe: 'bg-orange',
  warn: 'bg-warn-dot',
  neutral: 'bg-control',
}

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={clsx('rounded-full px-2.5 py-0.5 text-xs font-bold', toneClass[tone])}>{children}</span>
  )
}

// ---------------------------------------------------------------- RailButton (το στρογγυλό βέλος)

export function RailButton({
  joined,
  caption,
  label,
  disabled,
  onClick,
  children,
}: {
  joined: boolean
  caption: string
  label: string
  disabled?: boolean
  onClick: () => void
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-0.5 pt-0.5">
      <button
        type="button"
        aria-label={label}
        aria-pressed={joined}
        disabled={disabled}
        onClick={onClick}
        className={clsx(
          'flex h-12 w-12 items-center justify-center rounded-full border-[1.5px] transition hover:brightness-95 disabled:opacity-40',
          joined ? 'border-leaf bg-leaf text-white' : 'border-control-2 bg-white text-ink',
        )}
      >
        {joined ? <CheckIcon /> : <ArrowLeftIcon />}
      </button>
      <span className="text-xs font-bold text-ink-2">{caption}</span>
      {children}
    </div>
  )
}

// ---------------------------------------------------------------- NamePill

export type PillVariant = 'normal' | 'orange' | 'me' | 'me-orange'

const pillClass: Record<PillVariant, string> = {
  normal: 'bg-chip text-chip-ink border-chip-line font-medium',
  orange: 'bg-orange-soft text-orange-ink border-orange-line font-semibold',
  me: 'bg-leaf-soft text-leaf-ink border-leaf font-bold',
  'me-orange': 'bg-orange-soft text-orange-ink border-orange font-bold',
}

export function NamePill({
  name,
  variant,
  hasComment,
  canAddComment,
  onClick,
  label,
  compact = false,
  maybe = false,
}: {
  name: string
  variant: PillVariant
  hasComment: boolean
  canAddComment: boolean
  onClick?: () => void
  label: string
  /** Μικρότερο, για μεγάλες λίστες (π.χ. ηθοποιά). */
  compact?: boolean
  /** «Ίσως»: διακεκομμένο περίγραμμα και μικρό «ίσως» μέσα στο όνομα. */
  maybe?: boolean
}) {
  const interactive = !!onClick
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!interactive}
      aria-label={label}
      className={clsx(
        'inline-flex items-center rounded-full border',
        compact
          ? 'min-h-6 gap-1 px-2 py-0 text-[13px] leading-tight'
          : 'min-h-9 gap-1.5 px-3 py-1 text-[15px]',
        pillClass[variant],
        maybe && 'border-dashed bg-transparent',
      )}
    >
      {name}
      {maybe && <span className="text-[11px] font-semibold opacity-70">ίσως</span>}
      {hasComment && <InfoIcon />}
      {canAddComment && <CommentPlusIcon />}
    </button>
  )
}

// ---------------------------------------------------------------- Segmented (επιλογή από 2–3)

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  size = 'md',
}: {
  label: string
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
  size?: 'md' | 'lg'
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={clsx('grid gap-1 bg-track p-1', size === 'lg' ? 'rounded-2xl' : 'rounded-full')}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={clsx(
            'font-bold',
            size === 'lg' ? 'min-h-13 rounded-xl' : 'min-h-10 rounded-full text-[15px]',
            o.value === value ? 'bg-ink text-white' : 'text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- Sheet (φύλλο από κάτω / συρτάρι από αριστερά)

export function Sheet({
  open,
  onOpenChange,
  side,
  title,
  header,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  side: 'bottom' | 'left'
  title: string
  header?: ReactNode
  children: ReactNode
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[rgba(15,23,18,0.45)]" />
        <Dialog.Content
          aria-describedby={undefined}
          className={clsx(
            'fixed z-50 flex flex-col gap-3.5 overflow-y-auto bg-white px-4 pb-6 outline-none',
            side === 'bottom'
              ? 'inset-x-0 bottom-0 mx-auto max-h-[88dvh] max-w-xl rounded-t-3xl pt-2.5'
              : 'inset-y-0 left-0 w-[min(340px,88vw)] rounded-r-3xl pt-4',
          )}
        >
          {side === 'bottom' && <div className="mx-auto h-1 w-10 rounded-full bg-control" />}
          <div className="flex items-center gap-3">
            {header}
            <Dialog.Title className="m-0 flex-1 text-xl leading-tight font-extrabold">{title}</Dialog.Title>
            <Dialog.Close
              aria-label="Κλείσιμο"
              className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-chip"
            >
              <CloseIcon />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

// ---------------------------------------------------------------- Avatar (φωτογραφία με εφεδρικό αρχικό)

export function Avatar({ src, name, size = 48 }: { src?: string; name: string; size?: number }) {
  const [broken, setBroken] = useState(false)
  return src && !broken ? (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      onError={() => setBroken(true)}
      className="flex-none rounded-full object-cover"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      aria-hidden="true"
      className="flex flex-none items-center justify-center rounded-full bg-leaf-soft font-extrabold text-leaf-ink"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {name.slice(0, 1)}
    </span>
  )
}

// ---------------------------------------------------------------- κουμπιά

export function PrimaryButton({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={clsx(
        'min-h-11 rounded-full bg-leaf px-4 text-[15px] font-bold text-white disabled:opacity-45',
        className,
      )}
      {...rest}
    />
  )
}

export function GhostButton({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={clsx(
        'min-h-11 rounded-full border border-control bg-white px-4 text-[15px] font-semibold',
        className,
      )}
      {...rest}
    />
  )
}

export function RoundIconButton({
  className,
  small,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { small?: boolean }) {
  return (
    <button
      type="button"
      className={clsx(
        'relative flex flex-none items-center justify-center rounded-full border border-control bg-white hover:brightness-95 disabled:opacity-35',
        small ? 'h-9 w-9' : 'h-11 w-11',
        className,
      )}
      {...rest}
    />
  )
}

// ---------------------------------------------------------------- ConfirmDialog («είσαι σίγουρο;»)

/** Ερώτηση επιβεβαίωσης πριν από κάτι που δεν αναιρείται. Το «Άκυρο» έχει την εστίαση. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  busy,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  confirmLabel: string
  busy?: boolean
  onConfirm: () => void
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-[rgba(15,23,18,0.55)]" />
        <Dialog.Content
          role="alertdialog"
          className="fixed inset-x-4 top-1/2 z-[60] mx-auto flex max-w-sm -translate-y-1/2 flex-col gap-3 rounded-3xl bg-white p-5 outline-none"
        >
          <Dialog.Title className="m-0 text-lg font-extrabold">{title}</Dialog.Title>
          <Dialog.Description className="m-0 text-[15px] text-ink-2">{description}</Dialog.Description>
          <div className="mt-1 grid grid-cols-2 gap-2">
            <Dialog.Close asChild>
              <GhostButton autoFocus>Άκυρο</GhostButton>
            </Dialog.Close>
            <button
              type="button"
              disabled={busy}
              onClick={onConfirm}
              className="min-h-11 rounded-full bg-danger px-4 text-[15px] font-bold text-white disabled:opacity-45"
            >
              {confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
