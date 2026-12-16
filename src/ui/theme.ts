/** Βάζει το θέμα (src/domain/theme.ts) στη σελίδα και το θυμάται στη συσκευή. */
import {
  INITIAL_FONT,
  INITIAL_THEME,
  parseTheme,
  THEME_FONTS,
  themeVariables,
  type Theme,
} from '../domain/theme'

const STORAGE_KEY = 'roka.theme'
let applied: string[] = []

function loadFont(font: string | undefined) {
  if (!font || font === INITIAL_FONT || !THEME_FONTS[font]) return
  const id = `theme-font-${font.replace(/\W/g, '')}`
  if (document.getElementById(id)) return
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?family=${font.replace(/ /g, '+')}:wght@${THEME_FONTS[font]}&display=swap`
  document.head.appendChild(link)
}

/** Βάζει το θέμα στη σελίδα. Σβήνει μόνο ό,τι είχε βάλει το ίδιο πριν. */
export function applyTheme(theme: Theme): void {
  const style = document.documentElement.style
  for (const name of applied) style.removeProperty(name)
  const vars = themeVariables(theme)
  for (const [name, value] of Object.entries(vars)) style.setProperty(name, value)
  applied = Object.keys(vars)
  loadFont(theme.font)
}

/** Το θέμα που αποθηκεύτηκε τελευταία φορά, για να μπει αμέσως στο άνοιγμα (πριν από τη σύνδεση). */
export function rememberedTheme(): Theme {
  try {
    return parseTheme(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'))
  } catch {
    return INITIAL_THEME
  }
}

export function rememberTheme(theme: Theme): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(theme))
}
