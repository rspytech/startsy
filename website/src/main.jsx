import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

import Test from './Test.jsx'

// Wake the free server while the visitor reads, so login is fast (plan: cold-start UX).
fetch(`${import.meta.env.VITE_API_URL || 'https://startsy.onrender.com'}/health`).catch(() => {})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* <App /> */}
    <Test/>
  </StrictMode>,
)
