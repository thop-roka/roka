/** Ποιο μέλος κρατά το κινητό: αποθηκεύεται τοπικά, ώστε να μη ρωτάμε σε κάθε άνοιγμα. */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useSyncExternalStore } from 'react'
import { useRepository } from '../../data/context'

const MEMBER_KEY = 'roka.memberId'
const listeners = new Set<() => void>()

function readMember(): string | null {
  try {
    return localStorage.getItem(MEMBER_KEY)
  } catch {
    return null
  }
}

export function setStoredMember(id: string | null) {
  try {
    if (id) localStorage.setItem(MEMBER_KEY, id)
    else localStorage.removeItem(MEMBER_KEY)
  } catch {
    // ιδιωτική περιήγηση χωρίς localStorage: μένει μόνο για αυτή τη συνεδρία
  }
  listeners.forEach((l) => l())
}

/** Το id του μέλους που έχει επιλέξει αυτό το κινητό, ή null. */
export function useMemberId(): [string | null, (id: string | null) => void] {
  const id = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    readMember,
    () => null,
  )
  return [id, setStoredMember]
}

/** Είναι συνδεδεμένο το κινητό με τον κοινό κωδικό; */
export function useSignedIn() {
  const repo = useRepository()
  const client = useQueryClient()
  const query = useQuery({ queryKey: ['session'], queryFn: () => repo.isSignedIn(), staleTime: Infinity })
  const refresh = useCallback(() => client.invalidateQueries({ queryKey: ['session'] }), [client])
  return { signedIn: query.data ?? false, loading: query.isLoading, refresh }
}
