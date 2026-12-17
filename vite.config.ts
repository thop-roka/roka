/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Στο GitHub Pages το site ζει στο https://<user>.github.io/<repo>/.
// Το deploy workflow βάζει BASE_PATH=/<repo>/. Τοπικά μένει "/".
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss()],
  // Τα αρχεία του τοπικού Supabase (Docker) δεν χρειάζεται να τα παρακολουθεί ο dev server.
  server: { watch: { ignored: ['**/supabase/**'] } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'supabase/functions/**/*.test.ts'],
  },
})
