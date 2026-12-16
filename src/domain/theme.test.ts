/// <reference types="node" />
import { readFileSync } from 'node:fs'
import {
  contrast,
  INITIAL_THEME,
  mix,
  parseTheme,
  sameTheme,
  THEME_COLORS,
  THEME_PRESETS,
  themeVariables,
  themeWarnings,
} from './theme'

// Το Vitest αδειάζει τα .css (και με ?raw): διαβάζουμε το αρχείο από τον δίσκο.
const css = readFileSync(`${process.cwd()}/src/index.css`, 'utf8')
const cssColor = (name: string) => css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1]

describe('θέμα', () => {
  it('τα αρχικά χρώματα είναι ίδια με το index.css', () => {
    const cssName = {
      leaf: 'leaf',
      ground: 'ground',
      ink: 'ink',
      orange: 'orange',
      warn: 'warn-dot',
      flag: 'flag-strong',
      danger: 'danger',
    }
    for (const c of THEME_COLORS) expect(cssColor(cssName[c.key]), c.key).toBe(c.initial)
  })

  it('το αρχικό θέμα δεν αλλάζει τίποτα', () => {
    expect(themeVariables(INITIAL_THEME)).toEqual({})
    expect(themeVariables({ colors: { leaf: '#2E7D4F' }, radius: 1, font: 'Commissioner' })).toEqual({})
  })

  it('από ένα βασικό χρώμα βγάζει και τις αποχρώσεις του', () => {
    const vars = themeVariables({ colors: { leaf: '#1f6fa8' } })
    expect(vars['--color-leaf']).toBe('#1f6fa8')
    expect(vars['--color-leaf-soft']).toBe(mix('#1f6fa8', '#ffffff', 0.83))
    expect(Object.keys(vars).every((k) => k.startsWith('--color-leaf'))).toBe(true)
  })

  it('γραμματοσειρά και γωνίες', () => {
    const vars = themeVariables({ colors: {}, font: 'Comfortaa', radius: 0 })
    expect(vars['--font-sans']).toContain("'Comfortaa'")
    expect(vars['--radius-2xl']).toBe('0rem')
    expect(themeVariables({ colors: {}, font: '<script>' })).toEqual({})
  })

  it('αγνοεί ό,τι δεν είναι έγκυρο', () => {
    expect(parseTheme({ colors: { leaf: 'red; background:url(x)' } })).toEqual(INITIAL_THEME)
    expect(parseTheme(null)).toEqual(INITIAL_THEME)
    expect(parseTheme({ colors: { leaf: '#123456' }, radius: 1.5 })).toEqual({
      colors: { leaf: '#123456' },
      radius: 1.5,
    })
  })

  it('αντίθεση και προειδοποιήσεις', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
    expect(themeWarnings(INITIAL_THEME)).toEqual([])
    expect(themeWarnings({ colors: { leaf: '#ffee88' } })).toHaveLength(1)
    for (const p of THEME_PRESETS) expect(themeWarnings(p.theme), p.name).toEqual([])
  })

  it('συγκρίνει θέματα με βάση το αποτέλεσμα', () => {
    expect(sameTheme(INITIAL_THEME, { colors: { leaf: '#2e7d4f' } })).toBe(true)
    expect(sameTheme(INITIAL_THEME, { colors: { leaf: '#000000' } })).toBe(false)
  })
})
