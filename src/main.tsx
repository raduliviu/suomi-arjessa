import '@fontsource-variable/familjen-grotesk/wght.css'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { browserStore, serverStore } from './lib/store.ts'
import './styles.css'

const preview = import.meta.env.MODE === 'demo'
createRoot(document.getElementById('root')!).render(
  <App store={preview ? browserStore() : serverStore()} preview={preview} />,
)
