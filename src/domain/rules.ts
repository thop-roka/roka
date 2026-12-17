/**
 * Οι κανόνες της ομάδας, ως καθαρές συναρτήσεις.
 * Δεν ξέρουν τίποτα για React ή για τη βάση: παίρνουν δεδομένα και επιστρέφουν αποτελέσματα.
 */
import { config } from '../config'
import type { CleaningStatus, DayKey, RehearsalBundle, Role } from './types'

/** Τα μέλη που είπαν «Ναι» σε έναν ρόλο, με τη σειρά που δήλωσαν. */
export function yesMembers(bundle: RehearsalBundle, role: Role): string[] {
  return bundle.participations
    .filter((p) => p.role === role && p.status === 'yes')
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
    .map((p) => p.memberId)
}

export function cleaningMembers(bundle: RehearsalBundle, status: Exclude<CleaningStatus, 'no'>): string[] {
  return bundle.cleaning
    .filter((c) => c.status === status)
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
    .map((c) => c.memberId)
}

/** Ο ρόλος με «Ναι» ενός μέλους σε μια πρόβα, αν έχει. */
export function roleOf(bundle: RehearsalBundle, memberId: string): Role | null {
  const p = bundle.participations.find((x) => x.memberId === memberId && x.status === 'yes')
  return p ? p.role : null
}

export function cleaningOf(bundle: RehearsalBundle, memberId: string): CleaningStatus {
  return bundle.cleaning.find((c) => c.memberId === memberId)?.status ?? 'no'
}

export function attends(bundle: RehearsalBundle | undefined, memberId: string): boolean {
  return !!bundle && roleOf(bundle, memberId) !== null
}

/** Οι δύο πρόβες μιας εβδομάδας (μία μπορεί να λείπει, π.χ. ακυρωμένη). */
export type WeekBundles = Partial<Record<DayKey, RehearsalBundle>>

/**
 * Πορτοκαλί: το μέλος δήλωσε «μόνο μία μέρα» για την εβδομάδα ΚΑΙ είπε «Ναι» και στις δύο πρόβες.
 * Τότε δεν ξέρουμε σε ποια θα έρθει, άρα μετρά ως αβέβαιο και στις δύο.
 */
export function isOrange(memberId: string, week: WeekBundles, oneDayMembers: ReadonlySet<string>): boolean {
  // Αν η μία πρόβα δεν θα γίνει, δεν υπάρχει αβεβαιότητα για την άλλη.
  if (week.tue?.rehearsal.cancelled || week.thu?.rehearsal.cancelled) return false
  return oneDayMembers.has(memberId) && attends(week.tue, memberId) && attends(week.thu, memberId)
}

export type ActorsLevel = 'ok' | 'maybe' | 'short'

export interface ActorsSummary {
  count: number
  certain: number
  uncertain: number
  level: ActorsLevel
  /** Πόσοι λείπουν για το όριο (0 αν φτάνουν). */
  missing: number
}

/**
 * Φτάνουν τα ηθοποιά για το πρόγραμμα εμψύχωσης;
 * - ok: οι σίγουροι φτάνουν το όριο
 * - maybe: φτάνουν μόνο αν έρθουν και οι πορτοκαλί
 * - short: δεν φτάνουν ούτε έτσι
 */
export function actorsSummary(
  bundle: RehearsalBundle,
  week: WeekBundles,
  oneDayMembers: ReadonlySet<string>,
  minActors: number = config.minActors,
): ActorsSummary {
  const actors = yesMembers(bundle, 'actor')
  const uncertain = actors.filter((m) => isOrange(m, week, oneDayMembers)).length
  const count = actors.length
  const certain = count - uncertain
  const level: ActorsLevel = certain >= minActors ? 'ok' : count >= minActors ? 'maybe' : 'short'
  return { count, certain, uncertain, level, missing: Math.max(0, minActors - count) }
}

export interface CleaningSummary {
  yes: string[]
  maybe: string[]
  covered: boolean
  missing: number
}

export function cleaningSummary(
  bundle: RehearsalBundle,
  minCleaning: number = config.minCleaning,
): CleaningSummary {
  const yes = cleaningMembers(bundle, 'yes')
  return {
    yes,
    maybe: cleaningMembers(bundle, 'maybe'),
    covered: yes.length >= minCleaning,
    missing: Math.max(0, minCleaning - yes.length),
  }
}

export interface FacilitationSummary {
  members: string[]
  full: boolean
  empty: boolean
  freeSlots: number
}

export function facilitationSummary(
  bundle: RehearsalBundle,
  max: number = config.maxFacilitators,
): FacilitationSummary {
  const members = yesMembers(bundle, 'facilitator')
  return {
    members,
    full: members.length >= max,
    empty: members.length === 0,
    freeSlots: Math.max(0, max - members.length),
  }
}

/** Μπορεί το μέλος να μπει στην εμψύχωση; (όχι αν είναι ήδη γεμάτη, εκτός αν είναι ήδη μέσα) */
export function canJoinFacilitation(bundle: RehearsalBundle, memberId: string): boolean {
  const f = facilitationSummary(bundle)
  return f.members.includes(memberId) || !f.full
}

/** Κείμενο «Λείπει 1» / «Λείπουν 3». */
export const missingText = (n: number) => (n === 1 ? 'Λείπει 1' : `Λείπουν ${n}`)

/** Οι πρόβες όπου η μαζική δήλωση θα βάλει το μέλος ηθοποιό: όσες δεν έχει ήδη δήλωση «Ναι». */
export function bulkTargets(bundles: RehearsalBundle[], memberId: string): string[] {
  return bundles
    .filter((b) => !b.rehearsal.cancelled && roleOf(b, memberId) === null)
    .map((b) => b.rehearsal.id)
}
