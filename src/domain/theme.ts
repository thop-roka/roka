/**
 * Το θέμα (χρώματα, γραμματοσειρά, γωνίες) που αλλάζει ο συντονιστής μέσα από το site.
 * Εδώ οι κανόνες (χωρίς DOM). Η εφαρμογή στη σελίδα είναι στο ui/theme.ts.
 *
 * Αποθηκεύονται μόνο λίγα «βασικά» χρώματα με απλά ονόματα. Οι αποχρώσεις τους (π.χ. το απαλό
 * πράσινο πίσω από ένα «Ναι») βγαίνουν αυτόματα, ώστε όποιος αλλάζει το θέμα να μη χρειάζεται
 * να ξέρει τίποτα από CSS. Ό,τι δεν αλλάχτηκε κρατά τις τιμές του src/index.css.
 */
import { z } from 'zod'

export type ThemeColorKey = 'ground' | 'ink' | 'leaf' | 'orange' | 'warn' | 'flag' | 'danger'

export interface ThemeColor {
  key: ThemeColorKey
  label: string
  hint: string
  /** Η τιμή στο src/index.css (ελέγχεται στα tests). */
  initial: string
}

/** Τα χρώματα που αλλάζει κανείς, με τη σειρά που εμφανίζονται. */
export const THEME_COLORS: ThemeColor[] = [
  { key: 'leaf', label: 'Κύριο χρώμα', hint: 'Κουμπιά «Ναι», «Δες τα», «Ανέβασμα»', initial: '#2e7d4f' },
  { key: 'ground', label: 'Φόντο σελίδας', hint: 'Πίσω από τις κάρτες', initial: '#f2f5f3' },
  { key: 'ink', label: 'Γράμματα', hint: 'Το κείμενο παντού', initial: '#17201b' },
  { key: 'orange', label: 'Μόνο μία μέρα', hint: 'Τα πορτοκαλί ονόματα', initial: '#ea8a3c' },
  { key: 'warn', label: 'Λείπουν', hint: 'Το «Λείπουν 3» και η κουκκίδα', initial: '#d9a400' },
  { key: 'flag', label: 'Εμψύχωση & σημαιάκια', hint: 'Τα μωβ', initial: '#4f46b8' },
  { key: 'danger', label: 'Διαγραφή', hint: 'Κάδος και μηνύματα λάθους', initial: '#b42318' },
]

/** Γραμματοσειρές του Google Fonts με ελληνικά. Η πρώτη είναι η αρχική. */
export const THEME_FONTS: Record<string, string> = {
  Commissioner: '400;500;600;700;800',
  'Noto Sans': '400;500;600;700;800',
  'Open Sans': '400;500;600;700;800',
  'Fira Sans': '400;500;600;700;800',
  'Alegreya Sans': '400;500;700;800',
  Comfortaa: '400;500;600;700',
  'Roboto Slab': '400;500;600;700;800',
  Literata: '400;500;600;700;800',
}
export const INITIAL_FONT = 'Commissioner'

const hex = z.string().regex(/^#[0-9a-f]{6}$/i)

export const themeSchema = z.object({
  colors: z
    .partialRecord(z.enum(['ground', 'ink', 'leaf', 'orange', 'warn', 'flag', 'danger']), hex)
    .default({}),
  font: z.string().optional(),
  /** Πόσο στρογγυλές οι γωνίες: 1 = όπως είναι, 0 = τετράγωνες, 2 = πολύ στρογγυλές. */
  radius: z.number().min(0).max(2).optional(),
})

export type Theme = z.infer<typeof themeSchema>

export const INITIAL_THEME: Theme = { colors: {} }

/** Διαβάζει θέμα από τη βάση ή το localStorage. Ό,τι δεν είναι έγκυρο αγνοείται. */
export function parseTheme(value: unknown): Theme {
  const parsed = themeSchema.safeParse(value)
  return parsed.success ? parsed.data : INITIAL_THEME
}

/** Έτοιμα θέματα για ένα πάτημα. */
export const THEME_PRESETS: { name: string; theme: Theme }[] = [
  { name: 'Ρόκα (αρχικό)', theme: INITIAL_THEME },
  { name: 'Θάλασσα', theme: { colors: { leaf: '#1f6fa8', ground: '#eef4f9', ink: '#132233' } } },
  { name: 'Λεβάντα', theme: { colors: { leaf: '#6a4c9c', ground: '#f5f2fa', flag: '#2f6f8f' } } },
  { name: 'Τερακότα', theme: { colors: { leaf: '#a8482a', ground: '#faf4ef', ink: '#2a1a14' } } },
  { name: 'Δάσος', theme: { colors: { leaf: '#1f5f3a', ground: '#eef3ea', ink: '#14231a' }, radius: 0.5 } },
]

// ---------------------------------------------------------------- χρώματα

function toRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex([r, g, b]: number[]): string {
  return `#${[r, g, b]
    .map((c) =>
      Math.round(Math.min(255, Math.max(0, c)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

/** Ανάμειξη: `amount` 0 = μόνο το a, 1 = μόνο το b. */
export function mix(a: string, b: string, amount: number): string {
  const x = toRgb(a)
  const y = toRgb(b)
  return toHex(x.map((c, i) => c + (y[i] - c) * amount))
}

const tint = (c: string, amount: number) => mix(c, '#ffffff', amount)
const shade = (c: string, amount: number) => mix(c, '#000000', amount)

/** Αντίθεση δύο χρωμάτων (WCAG): 1 έως 21. Για να διαβάζεται κείμενο χρειάζεται τουλάχιστον 4.5. */
export function contrast(a: string, b: string): number {
  const lum = (h: string) => {
    const [r, g, bl] = toRgb(h).map((c) => {
      const s = c / 255
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (hi + 0.05) / (lo + 0.05)
}

/** Οι μεταβλητές CSS (--color-…) που βγαίνουν από ένα βασικό χρώμα. */
function variablesFor(key: ThemeColorKey, c: string): Record<string, string> {
  switch (key) {
    case 'ground':
      return { ground: c, 'line-2': shade(c, 0.05), chip: mix(c, '#ffffff', 0.4), track: shade(c, 0.05) }
    case 'ink':
      return { ink: c, 'ink-2': tint(c, 0.15), muted: tint(c, 0.27), 'chip-ink': tint(c, 0.05) }
    case 'leaf':
      return {
        leaf: c,
        'leaf-ink': shade(c, 0.45),
        'leaf-soft': tint(c, 0.83),
        'leaf-wash': tint(c, 0.9),
        'leaf-line': tint(c, 0.78),
      }
    case 'orange':
      return {
        orange: c,
        'orange-ink': shade(c, 0.5),
        'orange-soft': tint(c, 0.8),
        'orange-line': tint(c, 0.45),
      }
    case 'warn':
      return { 'warn-dot': c, warn: shade(c, 0.5), 'warn-soft': tint(c, 0.82) }
    case 'flag':
      return {
        'flag-strong': c,
        flag: shade(c, 0.3),
        'flag-soft': tint(c, 0.88),
        'flag-line': tint(c, 0.78),
        'flag-control': tint(c, 0.68),
        'flag-dashed': tint(c, 0.2),
        'flag-wash': tint(c, 0.95),
      }
    case 'danger':
      return { danger: c, 'danger-soft': tint(c, 0.88), error: shade(c, 0.1) }
  }
}

const RADII: Record<string, number> = { lg: 0.5, xl: 0.75, '2xl': 1, '3xl': 1.5 }

/** Όλες οι μεταβλητές CSS που αλλάζει ένα θέμα (μόνο όσες διαφέρουν από το αρχικό). */
export function themeVariables(theme: Theme): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const { key, initial } of THEME_COLORS) {
    const c = theme.colors[key]?.toLowerCase()
    if (!c || c === initial) continue
    for (const [name, value] of Object.entries(variablesFor(key, c))) vars[`--color-${name}`] = value
  }
  if (theme.font && theme.font !== INITIAL_FONT && THEME_FONTS[theme.font]) {
    vars['--font-sans'] = `'${theme.font}', '${INITIAL_FONT}', system-ui, sans-serif`
  }
  if (theme.radius !== undefined && theme.radius !== 1) {
    for (const [k, rem] of Object.entries(RADII))
      vars[`--radius-${k}`] = `${+(rem * theme.radius).toFixed(3)}rem`
  }
  return vars
}

/** Προειδοποιήσεις για χρώματα που δύσκολα διαβάζονται. */
export function themeWarnings(theme: Theme): string[] {
  const color = (key: ThemeColorKey) => theme.colors[key] ?? THEME_COLORS.find((c) => c.key === key)!.initial
  const warnings: string[] = []
  if (contrast(color('ink'), color('ground')) < 4.5)
    warnings.push('Τα γράμματα δύσκολα διαβάζονται πάνω στο φόντο.')
  if (contrast(color('ink'), '#ffffff') < 4.5)
    warnings.push('Τα γράμματα δύσκολα διαβάζονται στις άσπρες κάρτες.')
  if (contrast('#ffffff', color('leaf')) < 4.5)
    warnings.push('Τα άσπρα γράμματα στα κουμπιά δύσκολα διαβάζονται: διάλεξε πιο σκούρο κύριο χρώμα.')
  if (contrast('#ffffff', color('danger')) < 4.5)
    warnings.push('Το κουμπί διαγραφής δύσκολα διαβάζεται: διάλεξε πιο σκούρο χρώμα διαγραφής.')
  return warnings
}

export function sameTheme(a: Theme, b: Theme): boolean {
  return JSON.stringify(themeVariables(a)) === JSON.stringify(themeVariables(b))
}
