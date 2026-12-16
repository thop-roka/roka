// Screenshots για τον οδηγό, από το demo (ψεύτικα ονόματα), σε μέγεθος κινητού.
// Γράφει PNG και shots.json με τις θέσεις των κουμπιών, για να μπουν βελάκια (annotate.py).
//
//   node scripts/guide/shoot.mjs <url του demo> <φάκελος εξόδου>
//
// Χρειάζεται google-chrome. Δες scripts/guide/README.md.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [url, out] = process.argv.slice(2)
if (!url || !out) throw new Error('Χρήση: node shoot.mjs <url> <φάκελος>')
mkdirSync(out, { recursive: true })

const PORT = 9341
const W = 390
const H = 844
const chrome = spawn(
  process.env.CHROME ?? 'google-chrome',
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    '--no-first-run',
    `--user-data-dir=${join(out, '.profile')}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
await sleep(2000)

const page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0
const pending = new Map()
const errors = []
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending.has(m.id)) (pending.get(m.id)(m), pending.delete(m.id))
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text)
})
const send = (method, params = {}) =>
  new Promise((r) => {
    const i = ++id
    pending.set(i, r)
    ws.send(JSON.stringify({ id: i, method, params }))
  })
const js = async (expr) =>
  (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result
    ?.result?.value

// Βρίσκει στοιχείο με selector και (προαιρετικά) κείμενο ή aria-label.
const FIND = `(sel, text) => [...document.querySelectorAll(sel)].find((e) => !text ||
  e.getAttribute('aria-label') === text || e.textContent.trim() === text || e.textContent.includes(text))`

/** Περιμένει (έως 8″) να εμφανιστεί το στοιχείο. */
async function waitFor(sel, text) {
  for (let i = 0; i < 40; i++) {
    if (await js(`!!(${FIND})(${JSON.stringify(sel)}, ${JSON.stringify(text)})`)) return
    await sleep(200)
  }
  const where = await js('location.href + " | " + document.body.innerText.slice(0, 200)')
  throw new Error(`Δεν εμφανίστηκε: ${sel} ${text ?? ''}\nΣελίδα: ${where}`)
}

async function click(sel, text) {
  await waitFor(sel, text)
  const ok = await js(
    `(() => { const e = (${FIND})(${JSON.stringify(sel)}, ${JSON.stringify(text)}); if (!e) return false; e.click(); return true })()`,
  )
  if (!ok) throw new Error(`Δεν βρέθηκε: ${sel} ${text ?? ''}`)
  await sleep(500)
}

async function scrollTo(sel, text, block = 'center') {
  await js(
    `(${FIND})(${JSON.stringify(sel)}, ${JSON.stringify(text)})?.scrollIntoView({ block: ${JSON.stringify(block)} })`,
  )
  await sleep(300)
}

async function rect(sel, text) {
  await waitFor(sel, text)
  const r =
    await js(`(() => { const e = (${FIND})(${JSON.stringify(sel)}, ${JSON.stringify(text)}); if (!e) return null;
    const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height } })()`)
  if (!r) throw new Error(`Δεν βρέθηκε για βελάκι: ${sel} ${text ?? ''}`)
  return r
}

const shots = []
/** marks: [selector, text, πλευρά από όπου έρχεται το βελάκι, ή 'badge' για πλαίσιο με αριθμό χωρίς βέλος] */
async function shot(name, marks, crop) {
  const resolved = []
  for (const [n, [sel, text, side]] of marks.entries())
    resolved.push({ n: n + 1, side, ...(await rect(sel, text)) })
  const r = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(join(out, `${name}.png`), Buffer.from(r.result.data, 'base64'))
  shots.push({ name, marks: resolved, crop: crop ?? null })
  console.log('✓', name)
}

async function setFiles(sel, files) {
  const { result } = await send('DOM.getDocument', { depth: -1 })
  const { result: q } = await send('DOM.querySelector', { nodeId: result.root.nodeId, selector: sel })
  await send('DOM.setFileInputFiles', { nodeId: q.nodeId, files })
  await sleep(400)
}

await send('Runtime.enable')
await send('Page.enable')
await send('DOM.enable')
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: true })
await send('Page.navigate', { url })
await sleep(2500)

// ---- 1. Είσοδος (κομμένο από το logo ως κάτω από το «Είσοδος», χωρίς τη σημείωση του demo)
await waitFor('#group-code')
const logoTop = (await rect('h1')).y - 12
const enter = await rect('button', 'Είσοδος')
await shot(
  '1-kodikos',
  [
    ['#group-code', null, 'badge'],
    ['button', 'Είσοδος', 'badge'],
  ],
  [Math.max(0, Math.round(logoTop)), Math.round(enter.y + enter.h + 14)],
)
await js(
  `(() => { const i = document.querySelector('#group-code'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'demo-roka'); i.dispatchEvent(new Event('input', { bubbles: true })) })()`,
)
await sleep(200)
await click('button', 'Είσοδος')
await sleep(800)
await shot('2-onoma', [['button', 'Ορέστης', 'badge']])
await click('button', 'Ορέστης')
await sleep(1200)

// ---- 6. Μαρούλια: η ερώτηση του Λευτέρη στην είσοδο (πριν κλείσει)
await shot('6-maroulia-erotisi', [
  ['button', 'Μαρούλια: 2 για συμπλήρωση', 'badge'],
  ['button', 'Δες τα', 'badge'],
])
await click('[role=status] button', 'Κλείσιμο')

// ---- 3. Δήλωση σε πρόβα: επόμενη εβδομάδα, Τρίτη
await click('button', 'Επόμενη εβδομάδα')
await sleep(600)
await scrollTo('[role=tablist]', null, 'start')
await shot('3-provo', [
  ['[role=tab]', 'Τρίτη', 'badge'],
  ['button', 'Έρχομαι ως ηθοποιός', 'left'],
  ['button', 'Μπαίνω στην εμψύχωση', 'left'],
])
await click('button', 'Έρχομαι ως ηθοποιός')
await sleep(600)
await scrollTo('button', 'Γράψε σχόλιο')
await shot('3-dilothike', [
  ['button', 'Γράψε σχόλιο', 'badge'],
  ['button', 'Δεν έρχομαι ως ηθοποιός', 'left'],
])
await click('button', 'Γράψε σχόλιο')
await js(
  `(() => { const t = document.querySelector('textarea'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, 'Θα αργήσω 10 λεπτά'); t.dispatchEvent(new Event('input', { bubbles: true })) })()`,
)
await sleep(300)
await scrollTo('button', 'Αποθήκευση')
await shot('3-sxolio', [['button', 'Αποθήκευση', 'badge']])
await click('button', 'Αποθήκευση')

// ---- 4. Καθαριότητα
await scrollTo('section[aria-label="Καθαριότητα"]', null, 'center')
await shot('4-katharotita', [
  ['button', 'Μπαίνω στην καθαριότητα', 'left'],
  ['section[aria-label="Καθαριότητα"] button', 'Ίσως', 'left'],
])

// ---- 5. Μήνας: μαζική δήλωση
await click('a', 'Μήνας')
await sleep(800)
await js('window.scrollTo(0, 0)')
await shot('5-minas', [
  ['a', 'Μήνας', 'badge'],
  ['button', 'Όλες', 'badge'],
  ['li button[aria-pressed]', 'Ηθοποιός', 'badge'],
])
await scrollTo('section[aria-label^="Εβδομάδα"] label', 'Μόνο μία μέρα', 'center')
await shot('5-mia-mera', [['section[aria-label^="Εβδομάδα"] label', 'Μόνο μία μέρα', 'badge']])

// ---- 6. Μαρούλια: η λίστα
await js('window.scrollTo(0, 0)')
await click('button', 'Μαρούλια: 2 για συμπλήρωση')
await sleep(600)
await shot('6-maroulia', [
  ['[role=dialog] li a', null, 'badge'],
  ['[role=dialog] li label', 'Το συμπλήρωσα', 'badge'],
  ['[role=dialog] button', 'Νέο μαρούλι', 'badge'],
])
await send('Input.dispatchKeyEvent', {
  type: 'keyDown',
  key: 'Escape',
  code: 'Escape',
  windowsVirtualKeyCode: 27,
})
await sleep(500)

// ---- 7. Πρακτικά
await shot('7-praktika-koumpi', [['button', 'Τα πρακτικά του Δημήτρη', 'right']], [0, 420])
await click('button', 'Τα πρακτικά του Δημήτρη')
await sleep(800)
await waitFor('[role=dialog] button', 'Άνοιγμα σελίδας 1 σε όλη την οθόνη')
await sleep(600)
await shot('7-praktika-palia', [
  ['[role=dialog] button', 'Παλαιότερα πρακτικά', 'badge'],
  ['[role=dialog] button', 'Άνοιγμα σελίδας 1 σε όλη την οθόνη', 'badge'],
  ['[role=dialog] button', 'Διαγραφή σελίδας 2', 'badge'],
])
await click('[role=dialog] button', 'Άνοιγμα σελίδας 1 σε όλη την οθόνη')
await sleep(900)
await shot('7-praktika-provoli', [
  ['[role=dialog] button', 'Επόμενη σελίδα', 'badge'],
  ['[role=dialog] button', 'Μεγέθυνση', 'badge'],
  ['[role=dialog] button', 'Κλείσιμο φωτογραφίας', 'badge'],
])
await click('[role=dialog] button', 'Κλείσιμο φωτογραφίας')
await sleep(500)
await setFiles('[role=dialog] input[type=file]', [
  join(process.cwd(), 'public/demo-minutes.svg'),
  join(process.cwd(), 'public/demo-minutes.svg'),
])
await scrollTo('[role=dialog] button', 'Ανέβασμα', 'end')
await shot('7-praktika', [
  ['[role=dialog] button', '2 φωτογραφίες', 'badge'],
  ['[role=dialog] button', 'Ανέβασμα', 'badge'],
])

writeFileSync(join(out, 'shots.json'), JSON.stringify({ width: W, height: H, scale: 2, shots }, null, 2))
console.log(errors.length ? `Σφάλματα σελίδας:\n${errors.join('\n')}` : 'Χωρίς σφάλματα σελίδας')
ws.close()
chrome.kill()
