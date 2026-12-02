import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './app.css'
import App from './App'
import { wakeServer } from './api'

// GitHub Pages has no rewrite rules: its 404 page sends /app/<path> here as ?p=<path> (see build-with-admin.sh).
const p = new URLSearchParams(location.search).get('p')
if (p?.startsWith('/app')) history.replaceState(null, '', p)

wakeServer()
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
