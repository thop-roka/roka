import { useMemo, useState } from 'react'
import { useMembers } from '../../data/hooks'
import { tagKey } from '../../domain/tags'
import { Avatar } from '../../ui/components'

/** Δεύτερο βήμα: «Ποιο άτομο είσαι;». Το κινητό το θυμάται μετά. */
export function PickMemberScreen({
  onPick,
  onSignOut,
}: {
  onPick: (id: string) => void
  onSignOut: () => void
}) {
  const members = useMembers()
  const [query, setQuery] = useState('')
  const list = useMemo(
    () => (members.data ?? []).filter((m) => !query || tagKey(m.name).includes(tagKey(query))),
    [members.data, query],
  )

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 py-6">
      <h1 className="m-0 text-2xl font-extrabold">Ποιο άτομο είσαι;</h1>
      <label className="flex flex-col gap-1 text-sm font-semibold text-ink-2">
        Αναζήτηση
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-11 rounded-xl border border-control bg-white px-3 text-base font-normal"
        />
      </label>
      {members.isLoading && <p className="text-muted">Φόρτωση…</p>}
      <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0">
        {list.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => onPick(m.id)}
              className="flex min-h-14 w-full items-center gap-2.5 rounded-2xl border border-line bg-white px-3 text-left text-base font-semibold"
            >
              <Avatar name={m.name} size={32} />
              {m.name}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onSignOut}
        className="mt-auto self-start text-sm font-semibold text-muted underline"
      >
        Έξοδος από την ομάδα
      </button>
    </main>
  )
}
