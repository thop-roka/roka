/**
 * Hooks του UI για ανάγνωση και αλλαγή δεδομένων (TanStack Query).
 * Κάθε αλλαγή ακυρώνει την cache. Το realtime (useLiveUpdates) κάνει το ίδιο όταν αλλάζει κάτι άλλο μέλος.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import type { Theme } from '../domain/theme'
import type { CleaningStatus, IsoDate, Role } from '../domain/types'
import { useRepository } from './context'

export const keys = {
  members: ['members'] as const,
  rehearsals: (from: IsoDate, to: IsoDate) => ['rehearsals', from, to] as const,
  oneDay: (from: IsoDate, to: IsoDate) => ['oneDay', from, to] as const,
  tags: ['tags'] as const,
  lettuces: ['lettuces'] as const,
  minutesIndex: ['minutes'] as const,
  minutesPhotos: (rehearsalId: string) => ['minutes', rehearsalId] as const,
  changes: (from: IsoDate, to: IsoDate) => ['changes', from, to] as const,
  theme: ['theme'] as const,
}

// ---------------------------------------------------------------- ανάγνωση

export function useMembers() {
  const repo = useRepository()
  return useQuery({ queryKey: keys.members, queryFn: () => repo.listMembers(), staleTime: 10 * 60 * 1000 })
}

export function useRehearsals(from: IsoDate, to: IsoDate) {
  const repo = useRepository()
  return useQuery({ queryKey: keys.rehearsals(from, to), queryFn: () => repo.listRehearsals(from, to) })
}

export function useOneDayWeeks(from: IsoDate, to: IsoDate) {
  const repo = useRepository()
  return useQuery({ queryKey: keys.oneDay(from, to), queryFn: () => repo.listOneDayWeeks(from, to) })
}

export function useTags() {
  const repo = useRepository()
  return useQuery({ queryKey: keys.tags, queryFn: () => repo.listTags() })
}

export function useLettuces() {
  const repo = useRepository()
  return useQuery({ queryKey: keys.lettuces, queryFn: () => repo.listLettuces() })
}

export function useMinutesIndex(enabled = true) {
  const repo = useRepository()
  return useQuery({ queryKey: keys.minutesIndex, queryFn: () => repo.listMinutes(), enabled })
}

export function useMinutesPhotos(rehearsalId: string | undefined) {
  const repo = useRepository()
  return useQuery({
    queryKey: keys.minutesPhotos(rehearsalId ?? ''),
    queryFn: () => repo.minutesPhotos(rehearsalId!),
    enabled: !!rehearsalId,
    // Τα links των φωτογραφιών ισχύουν μία ώρα: τα ανανεώνουμε πριν λήξουν.
    refetchInterval: 45 * 60 * 1000,
  })
}

export function useTheme() {
  const repo = useRepository()
  return useQuery({ queryKey: keys.theme, queryFn: () => repo.getTheme(), staleTime: 10 * 60 * 1000 })
}

export function useChanges(from: IsoDate, to: IsoDate) {
  const repo = useRepository()
  return useQuery({ queryKey: keys.changes(from, to), queryFn: () => repo.listChanges(from, to) })
}

// ---------------------------------------------------------------- αλλαγές

/** Ένα useMutation που ακυρώνει όλη την cache μόλις τελειώσει. */
function useRepoMutation<TInput, TResult>(fn: (input: TInput) => Promise<TResult>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSettled: () => client.invalidateQueries(),
  })
}

export function useSetRehearsalCancelled() {
  const repo = useRepository()
  return useRepoMutation((i: { rehearsalId: string; cancelled: boolean }) => repo.setRehearsalCancelled(i))
}

export function useSetParticipation() {
  const repo = useRepository()
  return useRepoMutation((i: { rehearsalId: string; memberId: string; role: Role | null }) =>
    repo.setParticipation(i),
  )
}

export function useSetComment() {
  const repo = useRepository()
  return useRepoMutation(
    (i: {
      kind: 'participation' | 'cleaning'
      rehearsalId: string
      memberId: string
      comment: string | null
    }) => (i.kind === 'cleaning' ? repo.setCleaningComment(i) : repo.setParticipationComment(i)),
  )
}

export function useSetCleaning() {
  const repo = useRepository()
  return useRepoMutation((i: { rehearsalId: string; memberId: string; status: CleaningStatus }) =>
    repo.setCleaning(i),
  )
}

export function useSetOneDayWeek() {
  const repo = useRepository()
  return useRepoMutation((i: { memberId: string; weekStart: IsoDate; value: boolean }) =>
    repo.setOneDayWeek(i),
  )
}

export function useBulkParticipation() {
  const repo = useRepository()
  return useRepoMutation((i: { memberId: string; rehearsalIds: string[] }) => repo.bulkParticipation(i))
}

export function useAddTag() {
  const repo = useRepository()
  return useRepoMutation((i: { rehearsalId: string; label: string; memberId: string }) =>
    repo.addRehearsalTag(i),
  )
}

export function useRemoveTag() {
  const repo = useRepository()
  return useRepoMutation((i: { rehearsalId: string; tagId: string }) => repo.removeRehearsalTag(i))
}

export function useAddLettuce() {
  const repo = useRepository()
  return useRepoMutation(
    (i: { name: string; url: string; deadline: IsoDate; forEveryone: boolean; memberId: string }) =>
      repo.addLettuce(i),
  )
}

export function useSetLettuceDone() {
  const repo = useRepository()
  return useRepoMutation((i: { lettuceId: string; memberId: string; done: boolean }) =>
    repo.setLettuceDone(i),
  )
}

export function useArchiveLettuce() {
  const repo = useRepository()
  return useRepoMutation((id: string) => repo.archiveLettuce(id))
}

export function useUploadMinutes() {
  const repo = useRepository()
  return useRepoMutation((i: { rehearsalId: string; file: Blob; memberId: string; text?: string }) =>
    repo.uploadMinutes(i),
  )
}

export function useDeleteMinutesPhoto() {
  const repo = useRepository()
  return useRepoMutation((photoId: string) => repo.deleteMinutesPhoto(photoId))
}

export function useSaveTheme() {
  const repo = useRepository()
  return useRepoMutation((i: { theme: Theme; memberId: string }) => repo.saveTheme(i))
}

// ---------------------------------------------------------------- realtime

/** Όταν άλλο μέλος αλλάξει κάτι, ξαναφορτώνουμε. Ένα μικρό debounce μαζεύει πολλές αλλαγές μαζί. */
export function useLiveUpdates(enabled: boolean) {
  const repo = useRepository()
  const client = useQueryClient()
  useEffect(() => {
    if (!enabled) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = repo.subscribe(() => {
      clearTimeout(timer)
      timer = setTimeout(() => void client.invalidateQueries(), 300)
    })
    return () => {
      clearTimeout(timer)
      unsubscribe()
    }
  }, [repo, client, enabled])
}
