import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './lib/i18n'
import './styles/theme.css'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Missing #root')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
