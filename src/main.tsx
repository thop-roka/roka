import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { createRepositoryFromEnv, dataSourceFromEnv } from './data'
import { DEMO_GROUP_CODE } from './data/memory/memoryRepository'
import './index.css'

const demo = dataSourceFromEnv() === 'memory'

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
  </StrictMode>,
)
