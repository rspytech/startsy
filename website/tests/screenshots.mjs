// Screenshots of every web-app screen at 360px and 1280px into docs/phase2/screenshots (throwaway test server).
//   node tests/screenshots.mjs
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const WEB = process.env.TEST_WEB_URL || 'http://localhost:4173'
const API = process.env.TEST_API_URL || 'http://localhost:5180'
const OUT = new URL('../../docs/phase2/screenshots/', import.meta.url)
await mkdir(OUT, { recursive: true })

const { accessToken, refreshToken } = await (await fetch(`${API}/api/authenticate`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier: 'testfounder', password: 'Test@12345' }),
})).json()

const pages = {
  login: '/app/login', signup: '/app/signup', forgot: '/app/forgot',
  feed: '/app/', profile: '/app/profile', create: '/app/create', search: '/app/search',
  notifications: '/app/notifications', inbox: '/app/inbox', settings: '/app/settings',
}
const browser = await chromium.launch()
for (const [w, h] of [[360, 780], [1280, 800]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
  for (const [name, path] of Object.entries(pages)) {
    const page = await ctx.newPage()
    const authed = !['login', 'signup', 'forgot'].includes(name)
    await page.goto(`${WEB}/app/login`)
    await page.evaluate(([a, r, on]) => { localStorage.clear(); if (on) { localStorage.setItem('startsy.access', a); localStorage.setItem('startsy.refresh', r) } }, [accessToken, refreshToken, authed])
    await page.goto(WEB + path)
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: fileURLToPath(new URL(`${name}-${w}.png`, OUT)) })
    await page.close()
  }
  await ctx.close()
}
await browser.close()
console.log('screenshots saved')
