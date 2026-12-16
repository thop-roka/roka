import { config } from '../config'

/** Όλα τα migrations ως κείμενο (το Vite τα διαβάζει την ώρα του test). */
const migrations = import.meta.glob('../../supabase/migrations/*.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/**
 * Το όριο εμψυχωτών ελέγχεται και στη βάση (trigger). Αν αλλάξει στο config,
 * πρέπει να αλλάξει και στο migration: αυτό το test το θυμίζει.
 */
describe('config ↔ βάση', () => {
  it('έχει το ίδιο μέγιστο εμψυχωτών με το trigger της βάσης', () => {
    const sql = Object.values(migrations).join('\n')
    const match = sql.match(/max_facilitators\s+constant\s+int\s*:=\s*(\d+)/i)
    expect(match, 'δεν βρέθηκε το max_facilitators στα migrations').not.toBeNull()
    expect(Number(match![1])).toBe(config.maxFacilitators)
  })
})
