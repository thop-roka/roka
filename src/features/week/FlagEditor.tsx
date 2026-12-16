/** Σημαιάκια (tags) μιας πρόβας. Προσθήκη/αφαίρεση μόνο για όποιον είναι στην εμψύχωση. */
import { useState, type FormEvent } from 'react'
import { useAddTag, useRemoveTag, useTags } from '../../data/hooks'
import { cleanTagLabel, tagSuggestions } from '../../domain/tags'
import type { Tag } from '../../domain/types'
import { FlagIcon } from '../../ui/icons'
import { errorMessage, useToast } from '../../ui/toast'

export function Flags({
  rehearsalId,
  tags,
  canEdit,
  meId,
}: {
  rehearsalId: string
  tags: Tag[]
  canEdit: boolean
  meId: string
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const all = useTags()
  const add = useAddTag()
  const remove = useRemoveTag()
  const toast = useToast()

  const suggestions = tagSuggestions(all.data ?? [], tags, draft).slice(0, 8)

  function addLabel(label: string) {
    const clean = cleanTagLabel(label)
    if (!clean) return
    add.mutate(
      { rehearsalId, label: clean, memberId: meId },
      { onError: (e) => toast(errorMessage(e)), onSuccess: () => setDraft('') },
    )
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    addLabel(draft)
  }

  if (!tags.length && !canEdit) return null

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {tags.map((t) => (
          <span
            key={t.id}
            className="inline-flex min-h-7 items-center gap-1.5 rounded-full bg-flag-soft py-1 pr-1 pl-2.5 text-[13px] font-bold text-flag"
          >
            <FlagIcon />
            {t.label}
            {canEdit && (
              <button
                type="button"
                aria-label={`Αφαίρεση σημαιακιού ${t.label}`}
                onClick={() => remove.mutate({ rehearsalId, tagId: t.id })}
                className="flex h-5.5 w-5.5 items-center justify-center rounded-full bg-flag-line text-xs leading-none"
              >
                ×
              </button>
            )}
          </span>
        ))}
        {canEdit && (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="min-h-8 rounded-full border border-dashed border-flag-dashed bg-white px-2.5 text-[13px] font-bold text-flag"
          >
            + Σημαιάκι
          </button>
        )}
      </div>

      {canEdit && open && (
        <form
          onSubmit={submit}
          className="flex flex-col gap-2 rounded-2xl border border-flag-line bg-flag-wash p-3"
        >
          <label htmlFor={`flag-${rehearsalId}`} className="text-[13px] font-bold text-flag">
            Νέο σημαιάκι ή επιλογή από τη λίστα
          </label>
          <div className="flex gap-2">
            <input
              id={`flag-${rehearsalId}`}
              value={draft}
              maxLength={40}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="π.χ. Μάσκες"
              className="min-w-0 flex-1 rounded-xl border border-flag-control px-2.5 py-2 text-[15px]"
            />
            <button
              type="submit"
              disabled={!draft.trim() || add.isPending}
              className="min-h-10 rounded-xl bg-flag-strong px-3.5 text-sm font-bold text-white disabled:opacity-45"
            >
              Προσθήκη
            </button>
          </div>
          {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => addLabel(s.label)}
                  className="min-h-8 rounded-full border border-flag-control bg-white px-2.5 text-[13px] font-semibold text-flag"
                >
                  + {s.label}
                </button>
              ))}
            </div>
          )}
        </form>
      )}
    </div>
  )
}
