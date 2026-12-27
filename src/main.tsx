import '@fontsource-variable/familjen-grotesk/wght.css'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './styles/tokens.css'
import './styles/base.css'
import './styles.css'

createRoot(document.getElementById('root')!).render(<App />)
