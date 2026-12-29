import { createRoot } from 'react-dom/client'
import '@fontsource-variable/grandstander'
import '@fontsource-variable/atkinson-hyperlegible-next'
import './styles/base.css'
import './styles/screens.css'
import './styles/player.css'
import { App } from './App'
import { watchErrors } from './lib/track'

watchErrors()

createRoot(document.getElementById('root')!).render(<App />)
