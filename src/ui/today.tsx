/** Η «σημερινή» ημερομηνία. Τα tests και το demo βάζουν δική τους, ώστε να μη χαλάνε με τον χρόνο. */
import { createContext, useContext, type ReactNode } from 'react'

const TodayContext = createContext<(() => Date) | null>(null)

export function TodayProvider({ today, children }: { today?: Date; children: ReactNode }) {
  return <TodayContext.Provider value={today ? () => today : null}>{children}</TodayContext.Provider>
}

export function useToday(): Date {
  const fixed = useContext(TodayContext)
  return fixed ? fixed() : new Date()
}
