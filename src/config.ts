/**
 * Όλες οι ρυθμίσεις της ομάδας σε ένα σημείο.
 * Αλλάζεις εδώ ώρες, όρια ή περιόδους χωρίς να αγγίξεις άλλο κώδικα.
 *
 * Τα όρια που ελέγχει και η βάση (π.χ. `maxFacilitators`) υπάρχουν και στο
 * supabase/migrations. Αν τα αλλάξεις, άλλαξέ τα και εκεί (το test
 * src/domain/config.test.ts το θυμίζει).
 */
export interface Period {
  label: string
  /** ΕΕΕΕ-ΜΜ-ΗΗ */
  from: string
  to: string
}

export const config = {
  /** Το όνομα που φαίνεται πάνω στην εφαρμογή. */
  appName: 'Ρόκα της ΘΟΠ',

  /** Ημέρες πρόβας (1 = Δευτέρα … 7 = Κυριακή, ISO). */
  rehearsalWeekdays: { tue: 2, thu: 4 } as const,
  startTime: '20:00',
  cleaningTime: '19:30',

  /** Ελάχιστα ηθοποιά για να γίνει το πρόγραμμα εμψύχωσης. Οι εμψυχωτές δεν μετράνε. */
  minActors: 10,
  /** Ελάχιστα «Ναι» για να είναι καλυμμένη η καθαριότητα. Τα «Ίσως» δεν μετράνε. */
  minCleaning: 2,
  /** Μέγιστοι εμψυχωτές ανά πρόβα (ελέγχεται και στη βάση). */
  maxFacilitators: 2,

  /**
   * Περίοδοι όπου εμφανίζεται η επιλογή «Θα έρθω σε μία από τις δύο που δήλωσα».
   * Μια εβδομάδα τη δείχνει αν η Δευτέρα της πέφτει μέσα σε μια περίοδο (from/to: ΕΕΕΕ-ΜΜ-ΗΗ, και τα δύο μέσα).
   */
  oneDayPeriods: [{ label: 'Εξεταστική', from: '2026-12-01', to: '2027-02-15' }] as readonly Period[],

  /** Πόσες εβδομάδες δείχνει η καρτέλα «Μήνας». */
  monthWeeks: 4,

  /** Εφεδρική ανανέωση δεδομένων, αν χαθεί το realtime. */
  refetchMs: { normal: 2 * 60 * 60 * 1000, rehearsalDay: 30 * 60 * 1000 },

  /** Ονόματα που εμφανίζονται στα κουμπιά της κορυφής. */
  lettuceOwner: 'Λευτέρης',
  minutesOwner: 'Δημήτρης',
  /** Φωτογραφίες στο public/people/. Αν λείπει το αρχείο, φαίνεται το αρχικό του ονόματος. */
  lettuceOwnerPhoto: 'people/lefteris.webp',
  minutesOwnerPhoto: 'people/dimitris.webp',

  /** Πόσες μέρες πίσω δείχνει το Ιστορικό αλλαγών, και πόσες εβδομάδες τις παλιές πρόβες. */
  historyDays: 7,
  pastWeeks: 8,
} as const

export type Config = typeof config
