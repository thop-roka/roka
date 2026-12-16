import { createMemoryRepository } from './memory/memoryRepository'
import type { Repository } from './repository'
import { createSupabaseRepository } from './supabase/supabaseRepository'

export type DataSource = 'memory' | 'supabase'

/** Ποια πηγή δεδομένων χρησιμοποιούμε: από το VITE_DATA_SOURCE, αλλιώς supabase αν υπάρχει URL. */
export function dataSourceFromEnv(): DataSource {
  const explicit = import.meta.env.VITE_DATA_SOURCE
  if (explicit === 'memory' || explicit === 'supabase') return explicit
  return import.meta.env.VITE_SUPABASE_URL ? 'supabase' : 'memory'
}

export function createRepositoryFromEnv(): Repository {
  if (dataSourceFromEnv() === 'memory') return createMemoryRepository()
  const url = import.meta.env.VITE_SUPABASE_URL
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
  const groupEmail = import.meta.env.VITE_GROUP_EMAIL ?? 'omada@roka.app'
  if (!url || !anonKey) {
    throw new Error('Λείπουν τα VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Δες το .env.example.')
  }
  return createSupabaseRepository({ url, anonKey, groupEmail })
}

export type { Repository } from './repository'
export { RepositoryError } from './repository'
