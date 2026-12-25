// Builds startsy.in: one single-page app. VITE_API_URL = the website's server (web-backend on Render).
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const api = env.VITE_API_URL || 'https://startsy-web.onrender.com'
  // Strict Content-Security-Policy for the built site: only our own scripts, only our server.
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://res.cloudinary.com",
    `connect-src 'self' ${api} ${api.replace(/^http/, 'ws')}`, // ws(s):// for live chat
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "frame-src 'none'",
  ].join('; ')
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'csp',
        apply: 'build', // the dev server needs inline scripts for hot reload
        transformIndexHtml: (html) => html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />\n    <link rel="preconnect" href="${api}" crossorigin />`), // the connection to the server starts before the code is here
      },
    ],
    build: { sourcemap: false }, // never publish source maps
    server: { fs: { allow: ['..'] } }, // startsy world: the rules of the game are in web-backend/src/world, the site and the server use the same files
    define: { __API__: JSON.stringify(api), __BUILD__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 7) || 'local') },
  }
})
