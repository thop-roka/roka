/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_GROUP_EMAIL?: string
  readonly VITE_DATA_SOURCE?: 'memory' | 'supabase'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
