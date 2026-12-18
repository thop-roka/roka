/**
 * Η ΜΟΝΗ πόρτα του UI προς τα δεδομένα.
 * Δύο υλοποιήσεις: `memory/` (demo και tests, χωρίς βάση) και `supabase/` (κανονική λειτουργία).
 * Για άλλη βάση: γράψε μια τρίτη υλοποίηση αυτού του interface. Το UI δεν αλλάζει.
 */
import type {
  ChangeLogEntry,
  CleaningStatus,
  IsoDate,
  Lettuce,
  Member,
  MinutesEntry,
  MinutesPhoto,
  OneDayWeek,
  RehearsalBundle,
  Role,
  Tag,
} from '../domain/types'
import type { Theme } from '../domain/theme'

export interface Repository {
  // ---- σύνδεση με τον κοινό κωδικό ομάδας
  isSignedIn(): Promise<boolean>
  signIn(groupCode: string): Promise<void>
  signOut(): Promise<void>

  // ---- ανάγνωση
  listMembers(): Promise<Member[]>
  /** Πρόβες από `from` έως `to` (και τα δύο μέσα), με όλες τις δηλώσεις τους. */
  listRehearsals(from: IsoDate, to: IsoDate): Promise<RehearsalBundle[]>
  listOneDayWeeks(from: IsoDate, to: IsoDate): Promise<OneDayWeek[]>
  listTags(): Promise<Tag[]>
  /** Τα μαρούλια που δεν έχουν αρχειοθετηθεί και δεν έχει περάσει η προθεσμία τους. */
  listLettuces(): Promise<Lettuce[]>
  /** Όλες οι πρόβες που έχουν πρακτικά, η πιο πρόσφατη πρώτη. */
  listMinutes(): Promise<MinutesEntry[]>
  /** Οι σελίδες των πρακτικών μιας πρόβας, με τη σειρά που ανέβηκαν. */
  minutesPhotos(rehearsalId: string): Promise<MinutesPhoto[]>
  listChanges(from: IsoDate, to: IsoDate): Promise<ChangeLogEntry[]>

  // ---- δηλώσεις
  /** role = null → «Όχι» (το μέλος βγαίνει από την πρόβα). */
  setParticipation(input: { rehearsalId: string; memberId: string; role: Role | null }): Promise<void>
  setParticipationComment(input: {
    rehearsalId: string
    memberId: string
    comment: string | null
  }): Promise<void>
  setCleaning(input: { rehearsalId: string; memberId: string; status: CleaningStatus }): Promise<void>
  setCleaningComment(input: { rehearsalId: string; memberId: string; comment: string | null }): Promise<void>
  setOneDayWeek(input: { memberId: string; weekStart: IsoDate; value: boolean }): Promise<void>
  /** Μαζικό «Ναι» ως ηθοποιό. Επιστρέφει πόσες πρόβες άλλαξαν. */
  bulkParticipation(input: { memberId: string; rehearsalIds: string[] }): Promise<number>

  // ---- πρόβες που δεν θα γίνουν
  /** Οι δηλώσεις κρατιούνται, ώστε η επαναφορά να τις ξαναφέρνει. */
  setRehearsalCancelled(input: { rehearsalId: string; cancelled: boolean }): Promise<void>

  // ---- σημαιάκια
  addRehearsalTag(input: { rehearsalId: string; label: string; memberId: string }): Promise<void>
  removeRehearsalTag(input: { rehearsalId: string; tagId: string }): Promise<void>

  // ---- μαρούλια
  addLettuce(input: {
    name: string
    url: string
    deadline: IsoDate
    forEveryone: boolean
    memberId: string
  }): Promise<void>
  setLettuceDone(input: { lettuceId: string; memberId: string; done: boolean }): Promise<void>
  archiveLettuce(lettuceId: string): Promise<void>

  // ---- πρακτικά
  uploadMinutes(input: { rehearsalId: string; file: Blob; memberId: string; text?: string }): Promise<void>
  /** Σβήνει μία σελίδα (τη φωτογραφία και την εγγραφή της). */
  deleteMinutesPhoto(photoId: string): Promise<void>

  // ---- εμφάνιση (χρώματα κ.λπ.), κοινή για όλη την ομάδα
  getTheme(): Promise<Theme>
  saveTheme(input: { theme: Theme; memberId: string }): Promise<void>

  /** Ειδοποίηση όταν κάποιος άλλος αλλάξει κάτι (realtime). Επιστρέφει συνάρτηση διακοπής. */
  subscribe(onChange: () => void): () => void
}

/** Γνωστά λάθη που το UI δείχνει με κατανοητό μήνυμα. */
export class RepositoryError extends Error {
  constructor(
    public code: 'facilitation_full' | 'wrong_code' | 'not_signed_in' | 'unknown',
    message: string,
  ) {
    super(message)
  }
}
