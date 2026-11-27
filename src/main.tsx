import '@/styles/global.css'
import { createRoot } from 'react-dom/client'
import { iniciarBackend } from '@/shared/api'
import { App } from '@/app/App'

void iniciarBackend().then(() => {
  createRoot(document.getElementById('root')!).render(<App />)
})
