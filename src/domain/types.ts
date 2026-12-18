/** Ημερομηνία χωρίς ώρα, ως κείμενο ΕΕΕΕ-ΜΜ-ΗΗ (π.χ. "2027-01-12"). */
export type IsoDate = string

export type DayKey = 'tue' | 'thu'

export interface Member {
  id: string
  name: string
  phone: string | null
  isCoordinator: boolean
  /** Μπορεί να διαγράψει μια πρόβα που δεν θα γίνει (και να την επαναφέρει). */
  canCancelRehearsals: boolean
  /** Μπορεί να αρχειοθετήσει μαρούλια. */
  canArchiveLettuces: boolean
  active: boolean
}

export interface Rehearsal {
  id: string
  date: IsoDate
  startsAt: string
  cleaningAt: string
  cancelled: boolean
}

export type Role = 'facilitator' | 'actor'
export type YesNo = 'yes' | 'no'

export interface Participation {
  rehearsalId: string
  memberId: string
  role: Role
  status: YesNo
  comment: string | null
  updatedAt: string
}

export type CleaningStatus = 'yes' | 'maybe' | 'no'

export interface Cleaning {
  rehearsalId: string
  memberId: string
  status: CleaningStatus
  comment: string | null
  updatedAt: string
}

export interface Tag {
  id: string
  label: string
}

/** Μια πρόβα μαζί με όλες τις δηλώσεις της. Αυτό διαβάζει το UI. */
export interface RehearsalBundle {
  rehearsal: Rehearsal
  participations: Participation[]
  cleaning: Cleaning[]
  tags: Tag[]
}

/** Δήλωση «μόνο μία μέρα» ενός μέλους για μια εβδομάδα (week_start = Δευτέρα). */
export interface OneDayWeek {
  memberId: string
  weekStart: IsoDate
}

export interface Lettuce {
  id: string
  name: string
  url: string
  deadline: IsoDate
  createdBy: string | null
  /** Αφορά όλα τα άτομα: ο Λευτέρης ρωτά «Συμπλήρωσες;» και μετράει ποιος το συμπλήρωσε. */
  forEveryone: boolean
  doneBy: string[]
}

/** Μια πρόβα που έχει πρακτικά, και πόσες σελίδες (φωτογραφίες). */
export interface MinutesEntry {
  rehearsalId: string
  rehearsalDate: IsoDate
  pages: number
}

export interface MinutesPhoto {
  id: string
  rehearsalId: string
  url: string
  text: string | null
  uploadedBy: string | null
  createdAt: string
}

export interface ChangeLogEntry {
  id: string
  at: string
  memberId: string | null
  rehearsalId: string | null
  entity: string
  oldValue: string | null
  newValue: string | null
  comment: string | null
}
