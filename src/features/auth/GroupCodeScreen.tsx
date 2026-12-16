import { useState, type FormEvent } from 'react'
import { useRepository } from '../../data/context'
import { PrimaryButton } from '../../ui/components'
import { config } from '../../config'
import { RokaLogo } from '../../ui/art'
import { publicUrl } from '../../ui/photos'
import { errorMessage } from '../../ui/toast'

/** Πρώτο βήμα: ο κοινός κωδικός της ομάδας. Μία φορά ανά κινητό. */
export function GroupCodeScreen({ onSignedIn, demoHint }: { onSignedIn: () => void; demoHint?: string }) {
  const repo = useRepository()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await repo.signIn(code)
      onSignedIn()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-5">
      <div className="flex flex-col items-center gap-2">
        <RokaLogo size={88} />
        <h1 className="m-0 text-3xl font-black tracking-tight">{config.appName}</h1>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label htmlFor="group-code" className="text-[15px] font-semibold">
          Κωδικός ομάδας
        </label>
        <input
          id="group-code"
          type="password"
          autoComplete="current-password"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="min-h-12 rounded-xl border border-control bg-white px-3 text-base"
        />
        {error && (
          <p role="alert" className="m-0 text-sm font-semibold text-[#9f1239]">
            {error}
          </p>
        )}
        <PrimaryButton type="submit" disabled={busy || !code.trim()}>
          Είσοδος
        </PrimaryButton>
        {demoHint && <p className="m-0 text-sm text-muted">{demoHint}</p>}
        <a
          href={publicUrl('guide/index.html')}
          className="text-center text-sm font-semibold text-leaf-ink underline"
        >
          Πώς δουλεύει; Οδηγός χρήσης
        </a>
      </form>
    </main>
  )
}
