/** Μικρά μηνύματα στο κάτω μέρος της οθόνης (π.χ. «Η εμψύχωση έχει ήδη 2 άτομα»). */
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

const ToastContext = createContext<(message: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null)
  const show = useCallback((m: string) => {
    setMessage(m)
    window.setTimeout(() => setMessage((cur) => (cur === m ? null : cur)), 3500)
  }, [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4"
      >
        {message && (
          <div className="max-w-sm rounded-2xl bg-ink px-4 py-3 text-[15px] font-semibold text-white shadow-lg">
            {message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)

/** Κατανοητό μήνυμα από οποιοδήποτε λάθος. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'Κάτι πήγε στραβά. Δοκίμασε ξανά.'
}
