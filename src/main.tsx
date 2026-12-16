import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { createRepositoryFromEnv, dataSourceFromEnv } from './data'
import { DEMO_GROUP_CODE } from './data/memory/memoryRepository'
import './index.css'
import { applyTheme, rememberedTheme } from './ui/theme'

const demo = dataSourceFromEnv() === 'memory'

// Το θέμα της ομάδας από την προηγούμενη φορά, πριν φορτώσει οτιδήποτε (χωρίς «αναβόσβημα»).
applyTheme(rememberedTheme())

/** Πάνελ δοκιμών εμφάνισης (κουμπί 🎨 κάτω δεξιά). Μόνο στο dev: το build δεν το περιέχει. */
const ThemeTweaker = import.meta.env.DEV ? lazy(() => import('./dev/ThemeTweaker')) : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App
      repository={createRepositoryFromEnv()}
      demoHint={
        demo
          ? `Demo χωρίς βάση: ο κωδικός είναι «${DEMO_GROUP_CODE}». Οι αλλαγές χάνονται στο refresh.`
          : undefined
      }
    />
    {ThemeTweaker && (
      <Suspense>
        <ThemeTweaker />
      </Suspense>
    )}
  </StrictMode>,
)
