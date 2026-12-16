import { config } from '../../config'
import type {
  ChangeLogEntry,
  Cleaning,
  IsoDate,
  Lettuce,
  Member,
  MinutesPhoto,
  OneDayWeek,
  Participation,
  Rehearsal,
  Tag,
} from '../../domain/types'
import { INITIAL_THEME, type Theme } from '../../domain/theme'
import { rehearsalDates, shiftWeek } from '../../domain/week'

export interface MemoryState {
  members: Member[]
  rehearsals: Rehearsal[]
  participations: Participation[]
  cleaning: Cleaning[]
  oneDay: OneDayWeek[]
  tags: Tag[]
  rehearsalTags: { rehearsalId: string; tagId: string }[]
  lettuces: Omit<Lettuce, 'doneBy'>[]
  lettuceDone: { lettuceId: string; memberId: string }[]
  minutes: MinutesPhoto[]
  changes: ChangeLogEntry[]
  theme: Theme
}

export function emptyState(): MemoryState {
  return {
    members: [],
    rehearsals: [],
    participations: [],
    cleaning: [],
    oneDay: [],
    tags: [],
    rehearsalTags: [],
    lettuces: [],
    lettuceDone: [],
    minutes: [],
    changes: [],
    theme: INITIAL_THEME,
  }
}

/** Πρόβες Τρίτη/Πέμπτη από `fromWeek` για `weeks` εβδομάδες (όπως το generate_rehearsals της βάσης). */
export function generateRehearsals(fromWeek: IsoDate, weeks: number): Rehearsal[] {
  return Array.from({ length: weeks }).flatMap((_, i) => {
    const d = rehearsalDates(shiftWeek(fromWeek, i))
    return [d.tue, d.thu].map((date) => ({
      id: `r-${date}`,
      date,
      startsAt: config.startTime,
      cleaningAt: config.cleaningTime,
      cancelled: false,
    }))
  })
}
