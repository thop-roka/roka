/** Άνοιγμα του συρταριού των πρακτικών από οπουδήποτε (π.χ. από το Ιστορικό), σε συγκεκριμένη πρόβα. */
import { createContext, useContext, type ReactNode } from 'react'

type OpenMinutes = (rehearsalId?: string) => void

const OpenMinutesContext = createContext<OpenMinutes>(() => {})

export function OpenMinutesProvider({ open, children }: { open: OpenMinutes; children: ReactNode }) {
  return <OpenMinutesContext.Provider value={open}>{children}</OpenMinutesContext.Provider>
}

export function useOpenMinutes(): OpenMinutes {
  return useContext(OpenMinutesContext)
}
