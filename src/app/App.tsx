/**
 * Η ρίζα της εφαρμογής: providers, σύνδεση (κωδικός ομάδας → όνομα) και οθόνες.
 * Δέχεται repository και ημερομηνία ως props, ώστε τα tests να τρέχουν χωρίς βάση και χωρίς ρολόι.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { config } from '../config'
import { RepositoryProvider } from '../data/context'
import { useLiveUpdates, useMembers } from '../data/hooks'
import type { Repository } from '../data/repository'
import { GroupCodeScreen } from '../features/auth/GroupCodeScreen'
import { PickMemberScreen } from '../features/auth/PickMemberScreen'
import { useMemberId, useSignedIn } from '../features/auth/session'
import { HistoryPage } from '../features/history/HistoryPage'
import { MonthPage } from '../features/month/MonthPage'
import { isRehearsalDay } from '../features/week/model'
import { WeekPage } from '../features/week/WeekPage'
import { RokaWordmark } from '../ui/art'
import { ToastProvider } from '../ui/toast'
import { TodayProvider } from '../ui/today'
import { FloatingVegetables } from '../ui/vegetables'
import { Layout } from './Layout'

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Εφεδρική ανανέωση αν χαθεί το realtime: κάθε 2 ώρες, κάθε 30′ μέρα πρόβας.
        refetchInterval: () =>
          isRehearsalDay(new Date()) ? config.refetchMs.rehearsalDay : config.refetchMs.normal,
        refetchOnWindowFocus: true,
        staleTime: 60 * 1000,
        retry: 1,
      },
    },
  })
}

export function App({
  repository,
  today,
  demoHint,
  queryClient,
}: {
  repository: Repository
  today?: Date
  demoHint?: string
  queryClient?: QueryClient
}) {
  const [client] = useState(() => queryClient ?? createQueryClient())
  return (
    <QueryClientProvider client={client}>
      <RepositoryProvider repository={repository}>
        <TodayProvider today={today}>
          <FloatingVegetables />
          <ToastProvider>
            <HashRouter>
              <AuthGate demoHint={demoHint} />
            </HashRouter>
          </ToastProvider>
        </TodayProvider>
      </RepositoryProvider>
    </QueryClientProvider>
  )
}

function AuthGate({ demoHint }: { demoHint?: string }) {
  const session = useSignedIn()
  if (session.loading) return <Splash />
  if (!session.signedIn) return <GroupCodeScreen onSignedIn={session.refresh} demoHint={demoHint} />
  return <SignedIn />
}

/** Μετά τον κωδικό ομάδας: «ποιο άτομο είσαι;» και μετά οι οθόνες. */
function SignedIn() {
  const [memberId, setMemberId] = useMemberId()
  const members = useMembers()
  useLiveUpdates(!!memberId)

  // Το αποθηκευμένο μέλος μπορεί να έχει διαγραφεί ή απενεργοποιηθεί.
  const known = members.data?.some((m) => m.id === memberId && m.active)
  if (!memberId || (members.data && !known)) {
    return <PickMemberScreen onPick={setMemberId} />
  }

  return (
    <Layout meId={memberId} onSwitchMember={() => setMemberId(null)}>
      <Routes>
        <Route path="/" element={<WeekPage meId={memberId} />} />
        <Route path="/month" element={<MonthPage meId={memberId} />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <span role="img" aria-label={config.appName}>
        <RokaWordmark height={96} />
      </span>
    </div>
  )
}
