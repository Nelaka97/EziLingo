import { createRoot } from 'react-dom/client'
import '@fontsource-variable/grandstander'
import '@fontsource-variable/atkinson-hyperlegible-next'
import '../styles/base.css'
import './admin.css'
import { Admin } from './Admin'

createRoot(document.getElementById('root')!).render(<Admin />)
