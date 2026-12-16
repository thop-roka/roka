/**
 * Βάζει στη σελίδα το θέμα της ομάδας. Όσο ο συντονιστής δοκιμάζει χρώματα, βάζει το «πρόχειρο».
 * Το αποθηκευμένο θέμα μένει και στη συσκευή, ώστε την επόμενη φορά να φανεί αμέσως.
 */
import { useEffect } from 'react'
import { useTheme } from '../../data/hooks'
import type { Theme } from '../../domain/theme'
import { applyTheme, rememberTheme } from '../../ui/theme'

export function useApplyTheme(draft: Theme | null) {
  const saved = useTheme().data
  useEffect(() => {
    if (saved && !draft) rememberTheme(saved)
    const theme = draft ?? saved
    if (theme) applyTheme(theme)
  }, [draft, saved])
}
