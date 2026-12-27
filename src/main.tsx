import '@fontsource-variable/familjen-grotesk/wght.css'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { guestStore } from './lib/store/guest.ts'
import { serverStore } from './lib/store/server.ts'
import './styles.css'

/** Even looking at localStorage can throw, when the browser blocks it. */
function browserStorage() {
  try {
    return localStorage
  } catch {
    return undefined
  }
}

const preview = import.meta.env.MODE === 'demo'
createRoot(document.getElementById('root')!).render(
  <App store={preview ? guestStore(browserStorage()) : serverStore()} preview={preview} />,
)
