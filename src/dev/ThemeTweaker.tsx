/**
 * Πάνελ για δοκιμές εμφάνισης, μόνο στο `npm run dev` / `npm run dev:demo` (δεν μπαίνει στο build).
 * Διαβάζει τα χρώματα από το src/index.css και τα αλλάζει ζωντανά στη σελίδα.
 * Οι αλλαγές μένουν στο localStorage. Το «Αντιγραφή CSS» δίνει τις γραμμές για το index.css.
 */
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import css from '../index.css?raw'

interface Token {
  name: string
  value: string
  note?: string
}

const TOKENS: Token[] = [
  ...css.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6});(?:[ \t]*\/\*\s*(.*?)\s*\*\/)?/g),
].map((m) => ({ name: m[1], value: m[2].toLowerCase(), note: m[3] }))
const DEFAULT_FONT_STACK = css.match(/--font-sans:\s*([^;]+);/)?.[1].trim() ?? 'system-ui, sans-serif'

/** Γραμματοσειρές του Google Fonts με ελληνικά, και τα βάρη που έχουν. */
const FONTS: Record<string, string> = {
  Commissioner: '400;500;600;700;800',
  Inter: '400;500;600;700;800',
  'Noto Sans': '400;500;600;700;800',
  'Open Sans': '400;500;600;700;800',
  Roboto: '400;500;600;700;800',
  'Fira Sans': '400;500;600;700;800',
  'Source Sans 3': '400;500;600;700;800',
  'Alegreya Sans': '400;500;700;800',
  'Advent Pro': '400;500;600;700;800',
  Ubuntu: '400;500;700',
  Comfortaa: '400;500;600;700',
  Play: '400;700',
  'Roboto Slab': '400;500;600;700;800',
  'Noto Serif': '400;500;600;700;800',
  Literata: '400;500;600;700;800',
}
const DEFAULT_FONT = 'Commissioner'

/** Οι γωνίες που χρησιμοποιεί η εφαρμογή (Tailwind), σε rem. */
const RADII: Record<string, number> = { lg: 0.5, xl: 0.75, '2xl': 1, '3xl': 1.5 }

interface Tweaks {
  colors: Record<string, string>
  font: string
  radius: number
}
const EMPTY: Tweaks = { colors: {}, font: DEFAULT_FONT, radius: 1 }
const STORAGE_KEY = 'roka-theme-tweaks'

function load(): Tweaks {
  try {
    return { ...EMPTY, ...(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '') as Partial<Tweaks>) }
  } catch {
    return EMPTY
  }
}

function loadFont(font: string) {
  if (font === DEFAULT_FONT || !FONTS[font]) return
  const id = `tweak-font-${font.replace(/\W/g, '')}`
  if (document.getElementById(id)) return
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?family=${font.replace(/ /g, '+')}:wght@${FONTS[font]}&display=swap`
  document.head.appendChild(link)
}

function apply(t: Tweaks) {
  const root = document.documentElement.style
  for (const tok of TOKENS) {
    const v = t.colors[tok.name]
    if (v && v !== tok.value) root.setProperty(`--color-${tok.name}`, v)
    else root.removeProperty(`--color-${tok.name}`)
  }
  loadFont(t.font)
  if (t.font !== DEFAULT_FONT) root.setProperty('--font-sans', `'${t.font}', ${DEFAULT_FONT_STACK}`)
  else root.removeProperty('--font-sans')
  for (const [k, rem] of Object.entries(RADII)) {
    if (t.radius !== 1) root.setProperty(`--radius-${k}`, `${+(rem * t.radius).toFixed(3)}rem`)
    else root.removeProperty(`--radius-${k}`)
  }
}

function toCss(t: Tweaks): string {
  const lines: string[] = []
  if (t.font !== DEFAULT_FONT)
    lines.push(`  --font-sans: '${t.font}', ${DEFAULT_FONT_STACK.replace(/^'[^']*',\s*/, '')};`)
  for (const tok of TOKENS) {
    const v = t.colors[tok.name]
    if (v && v !== tok.value) lines.push(`  --color-${tok.name}: ${v}; /* ήταν ${tok.value} */`)
  }
  if (t.radius !== 1)
    for (const [k, rem] of Object.entries(RADII))
      lines.push(`  --radius-${k}: ${+(rem * t.radius).toFixed(3)}rem;`)
  return lines.join('\n')
}

// Το πάνελ έχει δικά του σταθερά χρώματα, για να μην αλλάζει όταν αλλάζεις το θέμα.
const S = {
  fab: {
    position: 'fixed',
    right: 12,
    bottom: 12,
    zIndex: 1000,
    width: 44,
    height: 44,
    borderRadius: 22,
    border: '1px solid #ccc',
    background: '#fff',
    fontSize: 22,
    boxShadow: '0 2px 10px rgba(0,0,0,.2)',
  },
  panel: {
    position: 'fixed',
    right: 12,
    bottom: 64,
    zIndex: 1000,
    width: 320,
    maxHeight: '75vh',
    overflowY: 'auto',
    background: '#fff',
    color: '#111',
    border: '1px solid #ccc',
    borderRadius: 10,
    padding: 12,
    boxShadow: '0 8px 30px rgba(0,0,0,.25)',
    font: '13px/1.35 system-ui, sans-serif',
  },
  row: { display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0' },
  btn: {
    border: '1px solid #bbb',
    background: '#f5f5f5',
    color: '#111',
    borderRadius: 6,
    padding: '4px 8px',
    font: 'inherit',
  },
  hex: {
    width: 74,
    font: '12px ui-monospace, monospace',
    border: '1px solid #ccc',
    borderRadius: 4,
    padding: '2px 4px',
  },
} satisfies Record<string, CSSProperties>

/** Πεδίο για hex: δέχεται ό,τι γράφεις, εφαρμόζει μόνο όταν είναι έγκυρο (#rrggbb). */
function HexInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    setText(value)
  }
  return (
    <input
      style={S.hex}
      value={text}
      onChange={(e) => {
        const x = e.target.value.trim()
        setText(x)
        if (/^#?[0-9a-fA-F]{6}$/.test(x)) onChange(x.startsWith('#') ? x : `#${x}`)
      }}
    />
  )
}

export default function ThemeTweaker() {
  const [open, setOpen] = useState(false)
  const [t, setT] = useState<Tweaks>(load)
  const [copied, setCopied] = useState(false)
  const out = useMemo(() => toCss(t), [t])

  useEffect(() => {
    apply(t)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(t))
  }, [t])

  const setColor = (name: string, v: string) =>
    setT((p) => ({ ...p, colors: { ...p.colors, [name]: v.toLowerCase() } }))

  if (!open)
    return (
      <button type="button" title="Θέμα (μόνο στο dev)" style={S.fab} onClick={() => setOpen(true)}>
        🎨
      </button>
    )

  return (
    <>
      <button type="button" title="Κλείσιμο" style={S.fab} onClick={() => setOpen(false)}>
        ✕
      </button>
      <div style={S.panel}>
        <div style={{ ...S.row, justifyContent: 'space-between', marginBottom: 6 }}>
          <strong>Θέμα</strong>
          <span style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              style={S.btn}
              disabled={!out}
              onClick={() => {
                void navigator.clipboard.writeText(out)
                setCopied(true)
                setTimeout(() => setCopied(false), 1500)
              }}
            >
              {copied ? 'Αντιγράφηκε ✓' : 'Αντιγραφή CSS'}
            </button>
            <button type="button" style={S.btn} onClick={() => setT(EMPTY)}>
              Επαναφορά
            </button>
          </span>
        </div>

        <label style={S.row}>
          <span style={{ width: 90 }}>Γραμματοσειρά</span>
          <select
            value={t.font}
            onChange={(e) => setT((p) => ({ ...p, font: e.target.value }))}
            style={{ flex: 1 }}
          >
            {Object.keys(FONTS).map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label style={S.row}>
          <span style={{ width: 90 }}>Γωνίες ×{t.radius}</span>
          <input
            type="range"
            min={0}
            max={2}
            step={0.25}
            value={t.radius}
            onChange={(e) => setT((p) => ({ ...p, radius: +e.target.value }))}
            style={{ flex: 1 }}
          />
        </label>
        <hr style={{ border: 0, borderTop: '1px solid #eee', margin: '8px 0' }} />

        {TOKENS.map((tok) => {
          const v = t.colors[tok.name] ?? tok.value
          const changed = v !== tok.value
          return (
            <div key={tok.name} style={S.row} title={tok.note}>
              <input
                type="color"
                value={v}
                onChange={(e) => setColor(tok.name, e.target.value)}
                style={{ width: 30, height: 24, padding: 0, border: 0, background: 'none' }}
              />
              <HexInput value={v} onChange={(x) => setColor(tok.name, x)} />
              <span style={{ flex: 1, minWidth: 0, fontWeight: changed ? 700 : 400 }}>
                {tok.name}
                {tok.note && <span style={{ color: '#888', fontWeight: 400 }}> · {tok.note}</span>}
              </span>
              {changed && (
                <button
                  type="button"
                  title={`Πίσω στο ${tok.value}`}
                  style={{ ...S.btn, padding: '0 6px' }}
                  onClick={() => setColor(tok.name, tok.value)}
                >
                  ↺
                </button>
              )}
            </div>
          )
        })}

        {out && (
          <pre
            style={{
              background: '#f6f6f6',
              padding: 8,
              borderRadius: 6,
              whiteSpace: 'pre-wrap',
              fontSize: 11,
              marginTop: 8,
            }}
          >
            {out}
          </pre>
        )}
      </div>
    </>
  )
}
