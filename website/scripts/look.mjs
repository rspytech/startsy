// Looks at pages of the test site and puts them side by side into one picture, to check a screen at several sizes in one go. Needs web-backend/scripts/test-server.mjs (5300)
// and the site (5173): node scripts/look.mjs <out.png> <founder1@example.com | owner | guest> <360x640,1280x800> world world/admin "world/admin>Hire>Keep"
// (Addresses without the first slash: Git Bash turns "/world" into a folder of the PC.) A ">" after an address presses the button with those words, one after the other; "~3" waits so many seconds. What goes wrong on a page is printed.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'

const [out, who, sizes, ...pages] = process.argv.slice(2), API = 'http://localhost:5300/web/v1', SITE = 'http://localhost:5173', KEEP = `${os.tmpdir()}/startsy-look.json` // the login protection allows ten sign-ins in a quarter of an hour, so one is kept
const guide = fs.readFileSync(new URL('../../CLAUDE.md', import.meta.url), 'utf8'), password = guide.match(/password `([^`]+)`/)[1]
const kept = fs.existsSync(KEEP) ? JSON.parse(fs.readFileSync(KEEP, 'utf8')) : {}, keep = (t) => { if (t) { kept[who] = t; fs.writeFileSync(KEEP, JSON.stringify(kept)) } }
const post = async (path, body) => { const r = await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return r.ok ? r.json() : null }
const email = who === 'owner' ? fs.readFileSync(new URL('../../web-backend/src/config/admins.js', import.meta.url), 'utf8').match(/ADMIN_EMAILS = \["([^"]+)"/)[1] : who
const me = who === 'guest' ? null : (kept[who] && (await post('/auth/refresh', { refreshToken: kept[who] }))) || (await post('/auth/login', { email, password }))
if (who !== 'guest' && !me) throw new Error(`${who} can't sign in`)
keep(me?.refreshToken)
const browser = await chromium.launch(), shots = []
let token = me?.refreshToken || kept[who]
for (const size of sizes.split(',')) {
  const [width, height] = size.split('x').map(Number), context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 900 }), page = await context.newPage()
  page.on('pageerror', (e) => console.log(size, 'ERROR', e.message)); page.on('console', (m) => m.type() === 'error' && console.log(size, 'console', m.text().slice(0, 300)))
  await page.goto(`${SITE}/email/finish.png`)
  await page.evaluate(([t, member]) => { if (member) localStorage.setItem('startsy.web.refresh', t); localStorage.setItem('startsy.world.sound', '{"guided":true}') }, [token, !!me]) // guided: without the tour
  for (const line of pages) {
    const [path, ...presses] = line.split('>').map((x) => x.trim()).filter(Boolean)
    await page.goto(`${SITE}/${path}`); await page.waitForTimeout(2500)
    for (const name of presses) { if (name[0] === '~') await page.waitForTimeout(name.slice(1) * 1000); else await page.getByRole('button', { name }).or(page.locator('summary, a').filter({ hasText: name })).first().dispatchEvent('click', {}, { timeout: 4000 }).catch(() => console.log(size, path, `no button "${name}"`)); await page.waitForTimeout(500) }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (wide > 0) console.log(size, path, `is ${wide} px too wide`)
    shots.push([`${size} ${line}`, width, (await page.screenshot()).toString('base64')])
  }
  token = (await page.evaluate(() => localStorage.getItem('startsy.web.refresh'))) || token
  await page.goto('about:blank'); await page.waitForTimeout(600); await context.close()
}
if (me) keep(token)
const sheet = await browser.newPage({ viewport: { width: Math.min(1800, shots.reduce((n, x) => n + x[1] + 12, 12)), height: 500 } }), esc = (t) => t.replace(/[<&>]/g, (c) => `&#${c.charCodeAt(0)};`)
await sheet.setContent(`<body style="margin:12px;background:#444;display:flex;flex-wrap:wrap;gap:12px;font:12px sans-serif;color:#fff">${shots.map(([name, w, data]) => `<div>${esc(name)}<img style="width:${w}px;display:block" src="data:image/png;base64,${data}"></div>`).join('')}</body>`)
await sheet.waitForTimeout(200); await sheet.screenshot({ path: out, fullPage: true }); await browser.close()
