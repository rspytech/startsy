import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'

const appFallback = (req, res, next) => {
  if (/^\/app(\/(?!.*\.\w+$).*)?$/.test(req.url.split('?')[0])) req.url = '/app/index.html'
  next()
}

// Two pages: the landing page (index.html) and the web app (app/index.html, served at /app).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const api = env.VITE_API_URL || 'https://startsy.onrender.com'
  const ws = api.replace(/^http/, 'ws')
  // Strict Content-Security-Policy for the built web app (D5): only our own scripts, only our server.
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https:",
    `connect-src 'self' ${api} ${ws}`,
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ')

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        // Dev/preview: /app/<anything> loads the web app (production does this via 404.html).
        name: 'app-fallback',
        configureServer(server) { server.middlewares.use(appFallback) },
        configurePreviewServer(server) { server.middlewares.use(appFallback) },
      },
      {
        name: 'app-csp',
        apply: 'build', // dev server needs inline scripts for hot reload
        transformIndexHtml: (html, ctx) =>
          ctx.path.startsWith('/app/')
            ? html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`)
            : html,
      },
    ],
    build: {
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          app: resolve(__dirname, 'app/index.html'),
        },
      },
    },
  }
})
