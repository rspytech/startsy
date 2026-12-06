import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

// Clickjacking guard: GitHub Pages can't send the header that forbids framing (frame-ancestors), so if another
// site puts startsy.in inside a frame, try to take over the whole tab, and never show the app inside the frame.
const framed = (() => { try { return window.top !== window.self } catch { return true } })()
if (framed) {
  try { window.top.location.replace(window.location.href) } catch { /* blocked: the message below stays */ }
  document.getElementById('root').textContent = 'Open startsy.in directly in your browser.'
} else {
  createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
}
