/** Φόρμα για νέο μαρούλι: όνομα, link, προθεσμία, αν αφορά όλα τα άτομα. Ο έλεγχος γίνεται με zod. */
import { addDays } from 'date-fns'
import { useState, type FormEvent } from 'react'
import { z } from 'zod'
import { config } from '../../config'
import { useAddLettuce } from '../../data/hooks'
import { toIso } from '../../domain/week'
import { GhostButton, PrimaryButton } from '../../ui/components'
import { errorMessage, useToast } from '../../ui/toast'
import { useToday } from '../../ui/today'

export const lettuceSchema = z.object({
  name: z.string().trim().min(2, 'Γράψε ένα όνομα.').max(80, 'Έως 80 χαρακτήρες.'),
  url: z
    .string()
    .trim()
    .regex(/^https?:\/\/\S+$/, 'Το link πρέπει να ξεκινά με https://'),
  deadline: z.iso.date('Διάλεξε ημερομηνία.'),
})

type Field = keyof z.infer<typeof lettuceSchema>

export function AddLettuceForm({ meId, onDone }: { meId: string; onDone: () => void }) {
  const today = useToday()
  const [values, setValues] = useState({ name: '', url: '', deadline: toIso(addDays(today, 7)) })
  const [forEveryone, setForEveryone] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const add = useAddLettuce()
  const toast = useToast()

  function submit(e: FormEvent) {
    e.preventDefault()
    const parsed = lettuceSchema.safeParse(values)
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {}
      for (const issue of parsed.error.issues) next[issue.path[0] as Field] ??= issue.message
      setErrors(next)
      return
    }
    setErrors({})
    add.mutate(
      { ...parsed.data, forEveryone, memberId: meId },
      { onSuccess: onDone, onError: (err) => toast(errorMessage(err)) },
    )
  }

  const field = (name: Field, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={`lettuce-${name}`} className="text-[13px] font-bold text-ink-2">
        {label}
      </label>
      <input
        id={`lettuce-${name}`}
        value={values[name]}
        onChange={(e) => setValues({ ...values, [name]: e.target.value })}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `lettuce-${name}-error` : undefined}
        className="min-h-11 rounded-xl border border-control px-3 text-[16px]"
        {...props}
      />
      {errors[name] && (
        <span id={`lettuce-${name}-error`} className="text-[13px] font-semibold text-warn">
          {errors[name]}
        </span>
      )}
    </div>
  )

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-3 rounded-2xl border-[1.5px] border-leaf bg-white p-3.5"
    >
      {field('name', 'Τι είναι', { placeholder: 'π.χ. Ψηφοφορία για το φεστιβάλ', autoComplete: 'off' })}
      {field('url', 'Link', { type: 'url', inputMode: 'url', placeholder: 'https://…', autoComplete: 'off' })}
      {field('deadline', 'Προθεσμία', { type: 'date', min: toIso(today) })}
      <label className="flex min-h-11 items-start gap-2.5 text-[15px] font-semibold">
        <input
          type="checkbox"
          checked={forEveryone}
          onChange={(e) => setForEveryone(e.target.checked)}
          className="mt-0.5 h-5.5 w-5.5 flex-none accent-leaf"
        />
        <span>
          Αφορά όλα τα άτομα
          <span className="block text-[13px] font-normal text-ink-2">
            Ο {config.lettuceOwner} θα ρωτά «Το συμπλήρωσες;» όποιο άτομο δεν το έχει συμπληρώσει.
          </span>
        </span>
      </label>
      <div className="flex gap-2">
        <PrimaryButton type="submit" disabled={add.isPending} className="flex-1">
          Προσθήκη
        </PrimaryButton>
        <GhostButton onClick={onDone}>Ακύρωση</GhostButton>
      </div>
    </form>
  )
}
