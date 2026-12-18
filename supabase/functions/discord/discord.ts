/** Επικοινωνία με το Discord: έλεγχος υπογραφής των αιτημάτων και αποστολή μηνυμάτων. */

// Στα tests δείχνει σε ψεύτικο Discord (DISCORD_API_URL). Κανονικά: το πραγματικό.
const API = Deno.env.get('DISCORD_API_URL') || 'https://discord.com/api/v10'

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}

let key: CryptoKey | null = null

/** Το Discord υπογράφει κάθε αίτημα (Ed25519). Χωρίς σωστή υπογραφή, το αίτημα απορρίπτεται. */
export async function verifyDiscord(req: Request, body: string, publicKeyHex: string): Promise<boolean> {
  const signature = req.headers.get('x-signature-ed25519')
  const timestamp = req.headers.get('x-signature-timestamp')
  if (!signature || !timestamp || !/^[0-9a-f]{128}$/i.test(signature)) return false
  key ??= await crypto.subtle.importKey('raw', hexToBytes(publicKeyHex), { name: 'Ed25519' }, false, [
    'verify',
  ])
  return crypto.subtle.verify(
    'Ed25519',
    key,
    hexToBytes(signature),
    new TextEncoder().encode(timestamp + body),
  )
}

/** Σύγκριση μυστικών χωρίς διαρροή χρόνου. */
export function sameSecret(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a)
  const y = new TextEncoder().encode(b)
  let diff = x.length ^ y.length
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diff === 0
}

export async function postMessage(channelId: string, token: string, message: unknown) {
  const res = await fetch(`${API}/channels/${channelId}/messages`, {
    method: 'POST',
    headers: { authorization: `Bot ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(message),
  })
  if (!res.ok) throw new Error(`Discord ${res.status}: ${await res.text()}`)
}

/** Μήνυμα με αρχεία (π.χ. οι φωτογραφίες των πρακτικών, ως 10 σε κάθε μήνυμα). */
export async function postFiles(
  channelId: string,
  token: string,
  message: Record<string, unknown>,
  files: { name: string; blob: Blob }[],
) {
  const form = new FormData()
  form.append(
    'payload_json',
    JSON.stringify({ ...message, attachments: files.map((f, id) => ({ id, filename: f.name })) }),
  )
  files.forEach((f, i) => form.append(`files[${i}]`, f.blob, f.name))
  const res = await fetch(`${API}/channels/${channelId}/messages`, {
    method: 'POST',
    headers: { authorization: `Bot ${token}` },
    body: form,
  })
  if (!res.ok) throw new Error(`Discord ${res.status}: ${await res.text()}`)
}

/** Αλλάζει ένα μήνυμα του bot (η κάρτα της πρόβας μετά από δήλωση). Ό,τι δεν δίνεται μένει όπως ήταν. */
export async function editMessage(channelId: string, token: string, messageId: string, message: unknown) {
  const res = await fetch(`${API}/channels/${channelId}/messages/${messageId}`, {
    method: 'PATCH',
    headers: { authorization: `Bot ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(message),
  })
  if (!res.ok) throw new Error(`Discord ${res.status}: ${await res.text()}`)
}

/** Δεύτερο μήνυμα σε απάντηση εντολής (π.χ. η δεύτερη πρόβα στο /πρόβες). */
export async function followUp(applicationId: string, interactionToken: string, message: unknown) {
  const res = await fetch(`${API}/webhooks/${applicationId}/${interactionToken}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(message),
  })
  if (!res.ok) throw new Error(`Discord ${res.status}: ${await res.text()}`)
}

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })

/** Τύποι απάντησης σε interaction. */
export const RESPONSE = { pong: 1, message: 4, update: 7 } as const
export const EPHEMERAL = 64
