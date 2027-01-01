// Browser tests for startsy.in (R1). Starts its own throwaway server (web-backend test server, port 5320) and the
// site's dev server (port 4173), then runs every flow on a 360px phone and a 1280px desktop.
//   node --test --test-concurrency=1 tests/e2e.mjs
// (Playwright's own runner hangs on this PC, so this drives Chromium directly.)
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import path from 'node:path'
import { chromium } from '@playwright/test'
import { hand, open, over, pass } from '../src/lib/stall.js'
import { cameFrom } from '../src/pages/public/dotLines.js'

const API_PORT = 5320
const WEB = 'http://localhost:4173'
const API = `http://localhost:${API_PORT}/web/v1`
const ADMIN = 'rajaschaudhari9@gmail.com'
const PW = 'Test@12345'
const screens = { phone: { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true }, desktop: { viewport: { width: 1280, height: 800 } } }
const procs = []
let browser

function start(cmd, args, opts, ready) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { ...opts, shell: process.platform === 'win32' && cmd === 'npx', stdio: ['ignore', 'pipe', 'pipe'] })
    procs.push(p)
    let out = ''
    const on = (d) => { out += d; if (ready.test(out)) resolve(p) }
    p.stdout.on('data', on)
    p.stderr.on('data', on)
    p.on('exit', (c) => reject(new Error(`${cmd} exited ${c}\n${out}`)))
    setTimeout(() => reject(new Error(`${cmd} did not start\n${out}`)), 120_000).unref()
  })
}

before(async () => {
  const root = path.resolve('..')
  await start(process.execPath, ['scripts/test-server.mjs'], { cwd: path.join(root, 'web-backend'), env: { ...process.env, PORT: String(API_PORT) } }, /Test server ready/)
  await start('npx', ['vite', '--port', '4173', '--strictPort'], { cwd: process.cwd(), env: { ...process.env, VITE_API_URL: `http://localhost:${API_PORT}` } }, /ready in|Local:/)
  browser = await chromium.launch()
})
after(async () => {
  await browser?.close()
  for (const p of procs) { try { process.platform === 'win32' ? spawnSync('taskkill', ['/pid', String(p.pid), '/T', '/F']) : p.kill() } catch { /* gone */ } }
})

async function withPage(screen, fn) {
  const ctx = await browser.newContext({ ...screens[screen], baseURL: WEB })
  const page = await ctx.newPage()
  page.setDefaultTimeout(20_000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|status of 4\d\d/.test(m.text()) && errors.push(m.text()))
  try {
    await fn(page, errors)
    assert.deepEqual(errors, [], 'no errors in the browser console')
  } finally {
    await ctx.close()
  }
}

const code = async (email) => (await (await fetch(`http://localhost:${API_PORT + 1}/code?email=${encodeURIComponent(email)}`)).json()).code
const apiLogin = async (email) => (await (await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: PW }) })).json()).accessToken
const apiCall = async (token, p, body) => (await fetch(API + p, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) })).json()

const apiDo = async (token, method, p, body) => fetch(API + p, { method, headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body) })
const mutualFollow = async (a, b) => {
  await apiDo(await apiLogin(`${a}@example.com`), 'POST', `/users/${b}/follow`)
  await apiDo(await apiLogin(`${b}@example.com`), 'POST', `/users/${a}/follow`)
}

// A second signed-in person in the same test (own browser context), with its own console-error check.
async function secondPerson(screen, email) {
  const ctx = await browser.newContext({ ...screens[screen], baseURL: WEB })
  const page = await ctx.newPage()
  page.setDefaultTimeout(20_000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|status of 4\d\d/.test(m.text()) && errors.push(m.text()))
  page.on('dialog', (d) => d.accept())
  await uiLogin(page, email)
  return { page, errors, close: () => ctx.close() }
}

async function uiLogin(page, email, password = PW) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()
  await page.waitForURL(/\/home/)
}

async function signup(page, { email, role, play }) { // play: "Play startsy world" was pressed, so the page is there already
  if (!play) await page.goto(`/signup?role=${role}`)
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Send code' }).click()
  await page.getByLabel('6-digit code').waitFor()
  await page.reload() // a phone often does that after a look at the inbox: it goes on where it was
  await page.getByText(`We sent a code to ${email}.`).waitFor()
  await page.getByLabel('6-digit code').pressSequentially(await code(email)) // the last digit sends it
  await page.getByLabel('Password', { exact: true }).fill('short')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.getByText('It needs 8 or more characters, with a letter and a number.').waitFor()
  await page.getByLabel('Password', { exact: true }).fill('Sign1upPass')
  await page.getByRole('button', { name: 'Create account' }).click()
  if (play) { // nobody has said yet which of the two they are
    await page.getByRole('heading', { name: 'Founder or builder?' }).waitFor()
    for (const r of [role === 'founder' ? 'builder' : 'founder', role]) await page.getByRole('radio', { name: new RegExp(`^${r}`, 'i') }).click() // one or the other, never both
    assert.equal(await page.getByRole('radio', { checked: true }).count(), 1)
    await page.getByRole('button', { name: 'Continue' }).click()
  }
  const username = email.split('@')[0].replace(/[^a-z0-9]/g, '').slice(0, 20)
  await page.getByRole('button', { name: play ? 'Next, my startup' : 'Finish and enter startsy' }).click() // too early: every empty field says what it needs, and the first one is ready to type in
  await page.getByText('Enter your college or your city.').waitFor()
  assert.equal(await page.getByRole('alert').count(), play ? 3 : 4)
  await page.waitForFunction(() => document.activeElement?.labels?.[0]?.textContent === 'Full name')
  await page.getByLabel('Full name').fill('E2E Person')
  await page.waitForFunction(() => /^e2e\.person/.test([...document.querySelectorAll('input')].find((x) => x.labels[0]?.textContent === 'Username').value)) // suggested from the name
  await page.getByLabel('Username').fill(username)
  await page.getByText('Available.').waitFor()
  await page.getByLabel('College or city').fill('VJTI Mumbai')
  if (play) { await page.getByRole('button', { name: 'Next, my startup' }).click(); return username }
  if (role === 'founder') await page.getByLabel('Startup name').fill('Hostel Hub')
  else await page.getByLabel('What are you good at?').fill('React, Figma')
  await page.getByRole('button', { name: 'Finish and enter startsy' }).click()
  await page.waitForURL(/\/home/)
  await page.getByRole('heading', { name: /Welcome, E2E/ }).waitFor()
  return username
}

// startsy world. giveStartup: somebody has one already and has played it for so many days (side door of the test server).
const sideDoor = async (p) => (await fetch(`http://localhost:${API_PORT + 1}${p}`)).json()
const giveStartup = (who, startup) => sideDoor(`/world-play?${new URLSearchParams({ email: `${who}@example.com`, city: 'pune', ...startup })}`)
const saved = (page) => { // the browser tells the server what was played, and this is the answer
  const answer = page.waitForResponse((r) => /"path":"\/world\/sync"/.test(r.request().postData()), { timeout: 45_000 }).then((r) => r.json())
  answer.catch(() => {}) // when the test stops before it comes, the reason it stopped for is the one to show
  return answer
}
const choose = async (where, label, name) => { await where.getByRole('button', { name: label }).click(); await where.getByRole('dialog', { name: label }).getByRole('button', { name: new RegExp(`^${name}`, 'i') }).click() }
async function openStartup(page, { style, biz, city, name }) { // from the page with the 25 businesses
  if (style) await page.getByRole('button', { name: style }).click()
  await page.getByRole('button', { name: new RegExp(`^${biz}`) }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Build this' }).click()
  if (city) await choose(page, 'Go to a city', city)
  else await page.getByRole('main').getByRole('listitem').first().getByRole('button').click()
  await page.getByRole('button', { name: /^Open in / }).click()
  await page.getByLabel('The name of your startup').fill(name)
  await page.getByRole('button', { name: 'Open the doors' }).click()
  const party = page.getByRole('dialog', { name: `${name} is open` })
  await party.getByRole('img', { name: `${name}, drawn as a pixel model` }).waitFor()
  await party.getByRole('button', { name: 'Serve the first customer' }).click()
  await party.waitFor({ state: 'detached' })
}
async function settingsOfTheGame(page) {
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('dialog').getByRole('link', { name: 'Settings' }).click()
}
async function serve(page, people) { // by hand, as they come: a tap with nobody in line serves nobody
  while ((await page.evaluate(() => window.world.S.game.tot.taps)) < people) await page.locator('[data-spot="serve"]').click()
}
async function tour(page) { // after the first customers a newcomer is shown around and can't walk off: whichever click comes next goes through all of it first
  const guide = page.getByRole('dialog', { name: 'What is where' }), seen = { times: 0 }
  await page.addLocatorHandler(guide, async () => {
    seen.times++
    for (const key of ['Escape', 'Escape']) await page.keyboard.press(key)
    for (let n = 1; n <= 7; n++) { await guide.getByText(`${n} of 7`).waitFor(); await guide.locator('.w-hole').waitFor(); await guide.getByRole('button', { name: n < 7 ? 'Next' : 'Start' }).click() }
  })
  return seen
}
const guided = (page) => page.addInitScript(() => localStorage.setItem('startsy.world.sound', '{"guided":true}')) // no tour for whoever is given an older startup
const fits = async (page) => assert.ok(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('.w-mid, .w-page')].map((e) => innerWidth + e.scrollWidth - e.clientWidth))) <= page.viewportSize().width, `no sideways scroll on ${page.url()}`) // not innerWidth: on a phone that grows with the page

test("Dot's stall: people come, pay what it costs, tip when it was quick, and three that walk off end the round", () => {
  const always = () => 0 // the first spot, the first good, one thing each
  let s = open()
  while (!s.spots.some(Boolean)) s = pass(s, 0.1, always)
  const [p] = s.spots.filter(Boolean)
  assert.equal(hand(s, p.wants[0] === 'chai' ? 'coconut' : 'chai'), s, 'nobody asked for that')
  const paid = hand(s, p.wants[0])
  assert.ok(paid.served === 1 && paid.sold > 0 && paid.tips === 5, 'served at once: the price and a tip')
  while (!over(s)) s = pass(s, 0.1, always)
  assert.equal(s.lost, 3)
  assert.equal(s.sold, 0)
  assert.equal(pass(s, 0.1, always), s, 'and then time stands still')
})

test('Dot knows where a visitor came from', () => {
  globalThis.window ??= { location: { hostname: 'www.startsy.in' } }
  const from = (search, referrer = '', agent = '') => cameFrom(search, referrer, agent)
  for (const [tag, want] of [['instagram', 'instagram'], ['ig', 'instagram'], ['WhatsApp', 'whatsapp'], ['x', 'x'], ['linkedin', 'linkedin'], ['poster', 'poster'], ['college-newsletter', 'email'], ['campus-fest', 'other']]) assert.equal(from(`?utm_source=${tag}`), want, tag)
  for (const [ref, want] of [['https://l.instagram.com/', 'instagram'], ['android-app://com.whatsapp/', 'whatsapp'], ['https://t.co/abc', 'x'], ['https://www.google.com/', 'google'], ['https://mail.google.com/', 'email'], ['https://www.reddit.com/', 'reddit'], ['https://netflix.com/', 'other'], ['https://www.startsy.in/blog/', null], ['', null]]) assert.equal(from('', ref), want, ref)
  assert.equal(from('?utm_source=whatsapp', 'https://l.instagram.com/'), 'whatsapp', 'the link decides')
  assert.equal(from('', '', 'Mozilla/5.0 (Linux; Android 14) Instagram 300.0'), 'instagram')
})

test('a page whose files are gone after a release loads itself again, then says so instead of staying black', async () => {
  const { page, close } = await secondPerson('phone', 'builder9@example.com')
  let gone = true, asked = 0
  await page.route('**/pages/app/Feedback.jsx*', (r) => { asked++; return gone ? r.abort() : r.continue() })
  await page.goto('/feedback')
  await page.getByText('The page did not arrive. Check your connection and try again.').waitFor()
  assert.equal(asked, 4, 'the site was loaded again three times')
  gone = false
  await page.getByRole('button', { name: 'Try again' }).click()
  await page.getByRole('heading', { level: 1 }).waitFor()
  await close()
})

test('phone: the map of India still answers after a zoom that began on a name, although the name went out of sight', () => withPage('phone', async (page) => {
  await page.goto('/world/new/kitchen')
  const map = page.locator('.w-scene'), cdp = await page.context().newCDPSession(page), { x, y, width, height } = await map.getByRole('button', { name: 'Bengaluru', exact: true }).boundingBox()
  const touch = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ x: x + width / 2, y: p, id })) })
  await touch('touchStart', y + height / 2, y - 110)
  for (let far = 13; far <= 130; far += 13) await touch('touchMove', y + height / 2 + far, y - 110 - far)
  await touch('touchEnd')
  await map.getByRole('button', { name: 'Bengaluru', exact: true }).waitFor({ state: 'detached' })
  await map.getByRole('button', { name: 'Hyderabad', exact: true }).tap()
  await page.getByRole('button', { name: 'Open in Hyderabad' }).waitFor()
}))

for (const screen of Object.keys(screens)) {
  const tag = `${screen}${Date.now() % 100000}`

  test(`${screen}: public pages load (landing, blog, article, legal)`, () => withPage(screen, async (page) => {
    await page.goto('/')
    await page.getByRole('heading', { level: 1, name: 'Starting made easy.' }).waitFor()
    await page.locator('#start').getByRole('link', { name: /Join as a Founder/ }).waitFor()
    await page.getByRole('heading', { name: 'Happening on startsy' }).waitFor()
    await page.getByRole('heading', { name: 'From the Community' }).waitFor()
    await page.getByRole('heading', { name: 'Find the people to build it with' }).waitFor() // the closing Join section
    assert.equal(await page.locator('a[href$=".apk"]').count(), 0, 'no APK links')
    await page.locator('a[href^="/blog/"]').first().waitFor()
    await page.goto('/blog')
    await page.locator('a[href^="/blog/"]').first().click()
    await page.getByRole('link', { name: 'All articles' }).waitFor()
    await page.goto('/privacy')
    await page.getByText('Draft, under review').waitFor()
    await page.goto('/terms')
    await page.getByRole('heading', { name: 'Terms of use' }).waitFor()
    await page.goto('/home')
    await page.waitForURL(/\/login/) // signed-in pages need an account
  }))

  for (const role of ['founder', 'builder']) {
    test(`${screen}: sign up as ${role}`, () => withPage(screen, async (page) => {
      const username = await signup(page, { email: `e2e${role}${tag}@example.com`, role })
      await page.goto(`/u/${username}`)
      await page.getByRole('heading', { name: 'E2E Person' }).waitFor()
      await page.getByText(role === 'founder' ? 'Hostel Hub' : 'Can help with').waitFor()
    }))
  }

  test(`${screen}: log in, log out, forgot and reset password`, () => withPage(screen, async (page) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill('builder1@example.com')
    await page.getByLabel('Password').fill('wrong-pass1')
    await page.getByRole('button', { name: 'Log in' }).click()
    await page.getByText('Wrong email or password.').waitFor()
    await uiLogin(page, 'builder1@example.com')
    await page.goto('/settings')
    await page.getByRole('button', { name: 'Log out' }).click()
    await page.waitForURL(WEB + '/')
    const email = screen === 'phone' ? 'builder2@example.com' : 'founder2@example.com'
    await page.goto('/forgot')
    await page.getByLabel('Email').fill(email)
    await page.getByRole('button', { name: 'Send code' }).click()
    await page.getByLabel('6-digit code').waitFor()
    await page.getByLabel('6-digit code').fill(await code(email))
    await page.getByLabel('New password').fill('Reset123pass')
    await page.getByRole('button', { name: 'Set new password' }).click()
    await page.waitForURL(/\/login/)
    await uiLogin(page, email, 'Reset123pass')
  }))

  test(`${screen}: create a post, a normal and an anonymous question, and an article`, () => withPage(screen, async (page) => {
    await uiLogin(page, screen === 'phone' ? 'founder3@example.com' : 'founder4@example.com')
    const composer = page.getByRole('form', { name: 'Create' })
    await composer.getByLabel('Text').click()
    await composer.getByLabel('Text').fill(`Shipping our beta ${tag}`)
    await composer.getByRole('button', { name: /^Topic:/ }).click() // startsy's own dropdown, not the phone's picker
    await page.getByRole('option', { name: 'Building' }).click()
    await composer.getByRole('button', { name: 'Topic: Building' }).waitFor()
    // Two photos from the gallery: each is cropped (Instagram-style) before it uploads.
    const png = { mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }
    await composer.locator('input[type="file"]').setInputFiles([{ name: 'one.png', ...png }, { name: 'two.png', ...png }])
    const crop = page.getByRole('dialog', { name: /Crop/ })
    await crop.getByRole('heading', { name: 'Crop 1 of 2' }).waitFor()
    await crop.getByRole('radio', { name: 'Square' }).click()
    await crop.getByRole('button', { name: 'Next' }).click()
    await crop.getByRole('heading', { name: 'Crop 2 of 2' }).waitFor()
    await crop.getByRole('button', { name: 'Done' }).click()
    await crop.waitFor({ state: 'detached' })
    await composer.getByRole('button', { name: 'Remove image' }).nth(1).waitFor()
    await composer.getByRole('button', { name: 'Post', exact: true }).click()
    await page.getByText(`Shipping our beta ${tag}`).waitFor()
    const photos = page.locator('article', { hasText: `Shipping our beta ${tag}` }).locator('img[loading="lazy"]')
    await photos.nth(1).waitFor({ state: 'attached' })
    assert.equal(await photos.count(), 2, 'both photos posted')

    for (const anon of [false, true]) {
      await composer.getByRole('tab', { name: 'Question' }).click()
      await composer.getByLabel('Title').fill(`${anon ? 'Anon' : 'Named'} question ${tag}?`)
      if (anon) await composer.getByLabel('Ask anonymously').check()
      await composer.getByRole('button', { name: 'Ask' }).click()
      await page.getByRole('link', { name: `${anon ? 'Anon' : 'Named'} question ${tag}?` }).waitFor()
    }
    const anonCard = page.locator('article', { hasText: `Anon question ${tag}?` })
    await anonCard.getByText('Anonymous').waitFor()

    await composer.getByRole('tab', { name: 'Article' }).click()
    await composer.getByLabel('Title').fill(`How we got our first 100 users ${tag}`)
    await composer.getByLabel('Text').fill(`## Start small\n\nWe talked to **every** student in our hostel.\n\n- Week one: 10 users\n- Week four: 100 users\n\n${'Notes. '.repeat(20)}`)
    await composer.getByRole('button', { name: 'Publish' }).click()
    await page.getByRole('link', { name: `How we got our first 100 users ${tag}` }).click()
    await page.getByRole('link', { name: /Public page/ }).click()
    await page.getByRole('heading', { level: 1, name: `How we got our first 100 users ${tag}` }).waitFor()
    await page.getByRole('heading', { name: 'Start small' }).waitFor()
  }))

  test(`${screen}: vote, comment, report; three reports hide a post`, () => withPage(screen, async (page) => {
    const authorToken = await apiLogin('founder5@example.com')
    const { post } = await apiCall(authorToken, '/posts', { type: 'post', body: `Report target ${tag}` })
    for (const r of ['builder5@example.com', 'builder6@example.com']) await apiCall(await apiLogin(r), '/reports', { targetType: 'post', targetId: post.id, reason: 'spam' })
    await uiLogin(page, 'builder7@example.com')
    await page.goto(`/post/${post.id}`)
    const card = page.locator('article').first()
    await card.getByRole('button', { name: 'Upvote' }).click()
    await card.getByRole('button', { name: 'Remove upvote' }).waitFor()
    await page.getByLabel('Comment', { exact: true }).fill(`Nice one ${tag}`)
    await page.getByRole('button', { name: 'Comment', exact: true }).click()
    await page.getByText(`Nice one ${tag}`).waitFor()
    page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'spam' : undefined))
    await card.getByRole('button', { name: 'More actions' }).click()
    await page.getByRole('menuitem', { name: 'Report' }).click()
    await card.getByText('Reported').waitFor()
    const after = await fetch(`${API}/posts/${post.id}`, { headers: { Authorization: `Bearer ${await apiLogin('builder8@example.com')}` } })
    assert.equal(after.status, 404, 'hidden after 3 reports')
  }))

  test(`${screen}: admin reaches /admin and moderates; others are blocked`, () => withPage(screen, async (page) => {
    await uiLogin(page, 'founder6@example.com')
    await page.goto('/admin')
    await page.waitForURL(/\/home/)
    assert.equal(await page.getByRole('link', { name: 'Admin' }).count(), 0)
    await page.goto('/settings')
    await page.getByRole('button', { name: 'Log out' }).click()
    await page.waitForURL(WEB + '/')

    const authorToken = await apiLogin('founder7@example.com')
    const { post } = await apiCall(authorToken, '/posts', { type: 'post', body: `Mod target ${tag}` })
    for (const r of ['builder3@example.com', 'builder4@example.com', 'builder9@example.com']) await apiCall(await apiLogin(r), '/reports', { targetType: 'post', targetId: post.id, reason: 'rude' })

    await uiLogin(page, ADMIN)
    await page.getByRole('link', { name: 'Admin' }).first().click()
    const menu = page.getByRole('button', { name: /^Admin: / })
    await page.getByRole('heading', { name: 'Members', exact: true }).waitFor()
    await menu.click()
    await page.getByRole('link', { name: 'Moderation' }).click()
    const item = page.locator('li', { hasText: `Mod target ${tag}` })
    await item.getByRole('button', { name: 'Remove' }).click()
    await item.waitFor({ state: 'detached' })
    await menu.click()
    await page.getByRole('link', { name: 'Users' }).click()
    await page.getByText('notadmin@example.com').waitFor()
  }))

  test(`${screen}: member sends feedback; admin resolves it, makes a link and an admin, filters Insights`, () => withPage(screen, async (page) => {
    const who = screen === 'phone' ? 'builder5' : 'builder6'
    await uiLogin(page, `${who}@example.com`)
    await page.goto('/feedback')
    await page.getByRole('button', { name: /An issue/ }).click()
    await page.getByRole('button', { name: 'Home and posts' }).click()
    await page.getByRole('button', { name: "I can't post" }).click()
    await page.getByLabel('Anything else? (optional)').fill(`Broken ${tag}`)
    await page.getByRole('button', { name: 'Send feedback' }).click()
    await page.getByRole('heading', { name: 'Thank you, we got it' }).waitFor()
    await page.goto('/settings')
    await page.getByRole('button', { name: 'Log out' }).click()
    await page.waitForURL(WEB + '/')

    page.on('dialog', (d) => d.accept())
    await uiLogin(page, ADMIN)
    await page.goto('/admin/feedback')
    const note = page.locator('li', { hasText: `Broken ${tag}` })
    await note.getByRole('button', { name: 'Mark resolved' }).click()
    await note.waitFor({ state: 'detached' })

    await page.goto('/admin/links')
    await page.getByLabel('Name', { exact: true }).fill(`Bio ${tag}`)
    await page.getByRole('button', { name: 'Make link' }).click()
    await page.getByText(/utm_source=instagram&utm_campaign=bio-/).first().waitFor()

    await page.goto(`/admin/users`)
    await page.getByLabel('Search users').fill(who)
    await page.getByRole('button', { name: 'Search' }).click()
    await page.getByRole('link', { name: new RegExp(`@${who}`) }).click()
    await page.getByRole('button', { name: 'Make admin' }).click()
    await page.getByText(/is now an admin/).waitFor()
    await page.getByRole('button', { name: 'Remove admin' }).click()
    await page.getByText(/is no longer an admin/).waitFor()

    await page.goto('/admin/insights')
    await page.getByRole('button', { name: 'Today' }).click()
    await page.getByRole('heading', { name: 'Hour by hour' }).waitFor()
    await page.getByText('Downloaded the Android app').waitFor()
    await page.getByRole('button', { name: 'Day before' }).click()
    await page.getByRole('button', { name: 'Yesterday', pressed: true }).waitFor()
    await fits(page)
  }))

  test(`${screen}: startsy world from the entry page: account, a startup in three steps, the first customers, the card on Home`, () => withPage(screen, async (page) => {
    await page.goto('/')
    const scene = page.locator('[data-dot="world"]')
    await scene.getByRole('heading', { name: 'Run a startup before you start one' }).waitFor()
    await scene.getByRole('link', { name: 'Play startsy world' }).click()
    await page.waitForURL(WEB + '/signup?play=1')
    await signup(page, { email: `e2eplay${tag}@example.com`, role: 'founder', play: true })
    await page.waitForURL(WEB + '/world/new')
    await openStartup(page, { biz: 'Cloud kitchen', name: `Dabba ${tag}` }) // in the first city of the list: Mumbai, from "VJTI Mumbai"
    const goal = page.getByRole('region', { name: 'Your next goal' }), pages = page.getByRole('navigation', { name: 'Pages of the game' })
    await goal.getByText('Serve 10 people by hand').waitFor()
    const guide = await tour(page)
    await serve(page, 10)
    await goal.getByRole('button', { name: /^Claim/ }).click()
    await fits(page)
    await pages.getByRole('link', { name: 'Product' }).click()
    const chai = page.locator('[data-spot="line-0"]')
    await chai.getByRole('button', { name: /S bills$/ }).click()
    await chai.getByText('Level 2').waitFor()
    await chai.getByRole('button').first().click() // a tap on the row: everything about this product
    const about = page.getByRole('dialog', { name: 'Cutting chai' })
    await about.getByRole('button', { name: 'What is COGS?' }).click() // the small i
    await page.getByRole('dialog', { name: /COGS/ }).getByRole('button', { name: 'Close' }).click()
    await about.getByRole('button', { name: 'Close' }).click()
    await fits(page)
    await page.getByRole('link', { name: 'Back to startsy' }).click()
    await page.getByRole('heading', { name: `Dabba ${tag}` }).waitFor() // on top of the Community
    await page.getByText(/ in Mumbai/).first().waitFor()
    await page.getByRole('link', { name: 'Open startsy world' }).click()
    await page.locator('[data-spot="serve"]').waitFor()
    assert.deepEqual([await page.getByRole('dialog').count(), guide.times], [0, 1], 'the opening is celebrated once, and there is one tour')
  }))

  test(`${screen}: startsy world through a friend's link: plays without an account, and an account keeps the startup`, () => withPage(screen, async (page) => {
    const friend = screen === 'phone' ? 'founder1' : 'founder7'
    await giveStartup(friend, { biz: 'cabs', name: 'Rani Rides' })
    await page.goto(`/world/?by=${friend}`)
    await page.getByText(`@${friend} sent you.`).waitFor()
    await openStartup(page, { biz: 'Cloud kitchen', city: 'pune', name: `Guest ${tag}` })
    await tour(page)
    await serve(page, 3)
    await page.reload() // so far only this browser knows about it
    await page.locator('[data-spot="serve"]').waitFor()
    await settingsOfTheGame(page)
    await page.getByRole('link', { name: 'Make an account' }).click()
    const me = await signup(page, { email: `e2eguest${tag}@example.com`, role: 'builder', play: true })
    await page.getByText('Saved to your account.').waitFor()
    assert.equal((await (await fetch(`${API}/world/s/${me}`)).json()).name, `Guest ${tag}`, 'the server has it')
    const theirs = await secondPerson(screen, `${friend}@example.com`)
    await theirs.page.goto('/notifications')
    await theirs.page.getByRole('link', { name: new RegExp(`opened Guest ${tag} in startsy world because of you`) }).click()
    await theirs.page.getByText('E2E Person is here because of you').waitFor()
    await theirs.page.getByRole('button', { name: 'Take it' }).first().click()
    assert.deepEqual(theirs.errors, [], "no errors in the friend's console")
    await theirs.close()

    await page.goto('/settings') // signed out, and back: the game says where the startup is
    await page.getByRole('button', { name: 'Log out' }).click()
    await page.waitForURL(WEB + '/')
    await page.goto('/world')
    await page.getByText(`Guest ${tag} is safe in your account.`).waitFor()
    await page.getByRole('link', { name: 'Log in' }).click()
    await page.getByLabel('Email').fill(`e2eguest${tag}@example.com`)
    await page.getByLabel('Password').fill('Sign1upPass') // as in signup()
    await page.getByRole('button', { name: 'Log in' }).click()
    await page.waitForURL(`${WEB}/world`)
    await page.locator('[data-spot="serve"]').waitFor()
  }))

  test(`${screen}: startsy world after some hours away: what came in, the server agrees with this browser, a friend to add, tips, and starting over`, () => withPage(screen, async (page) => {
    const me = screen === 'phone' ? 'builder3' : 'builder4'
    await giveStartup(me, { biz: 'snacks', name: `Bhel ${tag}`, city: 'indore' })
    await uiLogin(page, `${me}@example.com`)
    let answer = saved(page)
    await page.goto('/world')
    assert.ok(!(await answer).reset)
    const clock = await page.evaluate(() => window.world.S.game.t)
    await page.goto('/home')
    await sideDoor(`/world-older?email=${me}@example.com&seconds=${7200 + 58 - (clock % 60)}`) // back at a full minute, when the reminder lights up
    answer = saved(page)
    await page.goto('/world')
    await page.getByRole('dialog', { name: 'While you were away' }).getByRole('button', { name: 'Thank them' }).click()
    assert.ok(!(await answer).reset, 'the server plays the same two hours and comes to the same money')
    await page.getByRole('button', { name: /^Add a friend to your startup/ }).click({ timeout: 80_000 }) // every minute, until somebody is there
    const friend = page.getByRole('dialog', { name: 'Add a friend to your startup' })
    await friend.getByRole('button', { name: 'Send to friends' }).waitFor()
    await friend.getByRole('button', { name: 'Close', exact: true }).click()
    const line = page.getByRole('button', { name: 'Close this line' })
    await line.click() // the one with the stage
    await line.waitFor({ state: 'detached' })
    await page.getByRole('button', { name: 'Menu' }).click()
    await page.getByRole('dialog').getByRole('button', { name: /^Tips/ }).click()
    const tips = page.getByRole('dialog', { name: 'Tips' })
    await tips.getByText('Friends and deals').click()
    await tips.getByText('Every friend you bring makes you both 5% better for good. Up to ten count.').waitFor()
    await fits(page)
    await tips.getByRole('button', { name: /^Show me around/ }).click()
    await page.getByRole('dialog', { name: 'What is where' }).getByRole('button', { name: 'Close' }).click() // the second time it may be left
    await settingsOfTheGame(page)
    await page.getByRole('switch', { name: 'Your stage' }).click()
    await line.waitFor()
    await page.getByRole('button', { name: /Name of your startup/ }).click()
    await page.getByLabel('The name of your startup').fill(`Namkeen ${tag}`)
    await page.getByRole('button', { name: 'Save' }).click()
    await page.getByRole('button', { name: /^Start over/ }).click()
    const sure = page.getByRole('dialog', { name: `Close Namkeen ${tag}?` })
    await sure.getByText('Yours to keep: reputation, badges and the bonus from your friends.').waitFor()
    await sure.getByRole('button', { name: 'Close it and start over' }).click()
    await page.getByRole('heading', { name: 'What do you want to build?' }).waitFor()
    await openStartup(page, { style: 'Kingmaker', biz: 'Eco-friendly packaging', city: 'surat', name: `Leaf ${tag}` })
    await serve(page, 1)
    await fits(page)
  }))

  test(`${screen}: startsy world together: a cheer, a deal on which both have their say, the handshake, another share and the end, and a rival in the same city`, () => withPage(screen, async (page) => {
    const [mine, theirs] = screen === 'phone' ? ['founder2', 'builder1'] : ['founder8', 'builder0'] // nobody whose password another test has changed
    const city = screen === 'phone' ? 'nashik' : 'nagpur', rival = screen === 'phone' ? 'builder2' : 'builder9'
    for (const [who, biz, name] of [[mine, 'kitchen', 'Chai'], [theirs, 'packaging', 'Leaf'], [rival, 'kitchen', 'Idli']]) assert.ok((await giveStartup(who, { biz, city, name: `${name} ${tag}`, days: 9 })).stage >= 2, 'far enough for deals, and to share customers')
    await uiLogin(page, `${mine}@example.com`)
    const other = await secondPerson(screen, `${theirs}@example.com`)
    await other.page.goto('/world')
    await other.page.locator('[data-spot="serve"]').waitFor()
    await page.goto(`/world/?s=${theirs}`) // as posts and chats link to a startup
    await page.waitForURL(`${WEB}/world/s/${theirs}`)
    await page.getByRole('button', { name: 'Cheer', exact: true }).click()
    await page.getByRole('button', { name: 'Cheered' }).waitFor()
    await page.getByRole('button', { name: 'Offer a deal' }).click()
    const table = page.getByRole('dialog', { name: `Leaf ${tag}` })
    await table.getByText(`You use their boxes`).waitFor()
    const slide = async (box, share) => { await box.getByRole('slider').fill(String(share)); await box.getByRole('slider').dispatchEvent('change') }
    await slide(table, 0.8)
    await fits(page)
    await table.getByRole('button', { name: /^Offer \d/ }).click()
    await page.getByText(/^Sent\. /).waitFor()
    await page.getByRole('button', { name: 'Offered' }).waitFor()
    await fits(page)
    await page.goto(`/u/${theirs}`) // the same startup on their profile
    await page.getByRole('region', { name: 'startsy world' }).getByRole('link', { name: 'Visit' }).waitFor()
    await fits(page)
    await page.goto('/world')
    await other.page.getByRole('link', { name: 'Friends and letters, 2 waiting' }).click() // both have come while the game was open
    await other.page.getByRole('listitem').filter({ hasText: 'Test Founder' }).filter({ hasText: 'cheered for you' }).getByRole('button', { name: 'Take it' }).click()
    await other.page.getByRole('listitem').filter({ hasText: `Chai ${tag}` }).getByRole('button', { name: 'Look' }).click()
    const offer = other.page.getByRole('dialog', { name: `An offer from Chai ${tag}` })
    await offer.getByRole('button', { name: /^Agree to / }).waitFor() // as it is
    await slide(offer, 1)
    await fits(other.page)
    await offer.getByRole('button', { name: /^Offer \d/ }).click() // or for another share
    await other.page.getByText(/^Sent back\. /).waitFor()
    await page.getByRole('link', { name: /^Friends and letters, \d waiting/ }).click()
    await page.getByRole('listitem').filter({ hasText: `Leaf ${tag}` }).getByRole('button', { name: 'Look' }).click()
    const back = page.getByRole('dialog', { name: `An offer from Leaf ${tag}` })
    await back.getByText(/Before: /).waitFor()
    await back.getByRole('button', { name: /^Agree to / }).click()
    for (const [at, partner, says] of [[page, 'Leaf', 'supplies you'], [other.page, 'Chai', 'is your customer']]) { // it runs from here on, and each of them has their own handshake
      if (at !== page) await at.getByRole('listitem').filter({ hasText: `${partner} ${tag}` }).getByRole('button', { name: 'Shake hands' }).click()
      const hands = at.getByRole('dialog', { name: `${partner} ${tag} ${says}` })
      await fits(at)
      await hands.getByRole('button', { name: 'Shake hands' }).click()
      await hands.getByRole('button', { name: 'Go on', exact: true }).click()
      await at.goto('/world/friends/deals')
      await at.getByRole('listitem').filter({ hasText: `${partner} ${tag}` }).getByRole('button').first().click()
      await at.getByRole('dialog', { name: `${partner} ${tag}` }).getByRole('button', { name: 'New share' }).waitFor()
      await fits(at)
      if (at === page) await at.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click()
    }
    const run = other.page.getByRole('dialog', { name: `Chai ${tag}` })
    await run.getByRole('button', { name: 'New share' }).click()
    const again = other.page.getByRole('dialog', { name: `Chai ${tag}` })
    await slide(again, 1.2)
    await again.getByRole('button', { name: /^Offer \d/ }).click()
    await other.page.getByText(/^Sent\. /).waitFor()
    await other.page.getByRole('listitem').filter({ hasText: `Chai ${tag}` }).filter({ hasText: 'of every sale' }).getByRole('button').first().click()
    await run.getByRole('button', { name: 'End deal' }).click()
    await fits(other.page)
    await run.getByRole('button', { name: 'End it' }).click() // a day later it is over
    await other.page.getByText('It ends in one day.').waitFor()
    await other.page.getByRole('listitem').filter({ hasText: `Chai ${tag}` }).filter({ hasText: 'Ends soon' }).waitFor()
    await page.getByRole('button', { name: 'Find' }).first().click() // whom else to ask
    await page.getByRole('dialog').getByRole('listitem').first().waitFor()
    await fits(page)
    await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click()
    await page.goto('/notifications')
    await page.getByRole('link', { name: new RegExp(`Leaf ${tag} ends your deal`) }).waitFor()
    await page.goto('/world/marketing/customers') // two kitchens in one city: who gets how much of it, and why
    await page.locator('[data-spot="market"]').getByRole('listitem').first().getByRole('button').click()
    const split = page.getByRole('dialog', { name: /^Customers in / })
    await split.getByRole('listitem').filter({ hasText: `Idli ${tag}` }).filter({ hasText: '%' }).waitFor()
    await split.getByRole('button', { name: /^Price/ }).click()
    await page.waitForURL(/\/world\/product\/price$/)
    await fits(page)
    assert.deepEqual(other.errors, [], "no errors in the other founder's console")
    await other.close()
  }))

  test(`${screen}: startsy world, the cities: a franchise opened and bought back, a living town to look around in without asking the server, a building visited`, () => withPage(screen, async (page) => {
    const who = screen === 'phone' ? 'founder3' : 'founder4'
    await giveStartup(who, { biz: 'snacks', name: `Bhel ${tag}`, city: 'indore', days: 3, cash: 9e8 })
    await sideDoor(`/world-things?${new URLSearchParams({ email: `${who}@example.com`, list: 'villa:chennai' })}`)
    await uiLogin(page, `${who}@example.com`)
    await page.goto('/world/india')
    await page.getByRole('button', { name: 'Villa with a pool in Chennai' }).click() // the finest thing of a city stands on the map, and says whose it is once somebody taps it
    await page.getByRole('button', { name: new RegExp(`^@${who}`) }).waitFor()
    await page.getByRole('button', { name: 'Look', exact: true }).click()
    const town = page.getByRole('img', { name: /, a living town with \d+ startups?: / }), card = page.locator('[data-spot="cities"]')
    await town.waitFor()
    await card.getByText('How do you enter?').waitFor()
    await card.getByRole('button', { name: 'Partner', exact: true }).click()
    await card.getByRole('button', { name: 'Make a deal' }).or(card.getByText(/^Nobody at home there/)).first().waitFor() // whoever is at home there could open the door
    await card.getByRole('button', { name: 'Franchise', exact: true }).click()
    await card.getByText('Paid back in').waitFor()
    await fits(page)
    const answer = saved(page)
    await card.getByRole('button', { name: /^Open in / }).click()
    await page.getByText(/^City number \d+\. A new team starts there today/).waitFor()
    assert.ok(!(await answer).reset, 'the server agrees')
    const city = (await page.getByRole('main').getByRole('heading', { level: 2 }).first().innerText())
    await page.getByRole('button', { name: 'All of India', exact: true }).click()
    await page.getByText('Your cities').click()
    await page.getByRole('listitem').getByRole('button', { name: new RegExp(`^${city}, franchise`) }).click()
    const back = page.getByRole('button', { name: `Buy back the branch in ${city}` })
    await back.click()
    await back.waitFor({ state: 'detached' })
    await fits(page)
    const more = saved(page) // and then it can grow there
    await page.getByRole('button', { name: `Grow in ${city}` }).click()
    await page.getByRole('img', { name: '1 of 5 steps' }).waitFor()
    assert.ok(!(await more).reset, 'the server agrees with a step of growing')
    await page.getByRole('button', { name: 'Back to all of India' }).click()

    await page.getByText('All cities').click()
    await choose(page, 'Go to a city', 'Delhi') // no attraction there, and nobody's car: a tap on those says something else
    await page.getByRole('img', { name: /^Delhi, a living town with/ }).waitFor()
    const near = page.locator('.w-near')
    await near.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished))) // measured while it still opens, every click would land beside its building
    const box = await near.boundingBox(), over = async (x, y) => { await page.mouse.move(box.x + x, box.y + y); return (await near.evaluate((el) => el.style.cursor)) === 'pointer' }
    let asked = 0
    page.on('request', (r) => { if (/"path":"\/world\/(town|map|s\/)/.test(r.postData() || '')) asked++ })
    for (const to of [280, 120, 280, 120]) { await page.mouse.move(box.x + 200, box.y + 160); await page.mouse.down(); await page.mouse.move(box.x + to, box.y + 160, { steps: 6 }); await page.mouse.up() } // there and back
    assert.equal(asked, 0, 'looking around happens in the browser alone')
    await page.waitForTimeout(700) // until it has stopped gliding
    let at = null
    for (let y = 90; y < box.height - 60 && !at; y += 16) for (let x = 20; x < box.width - 20 && !at; x += 24) if (await over(x, y)) at = { x, y }
    await near.click({ position: at })
    await page.waitForURL(/\/world\/s\//)
    await page.goBack()
    await page.getByRole('img', { name: /^Delhi, a living town with/ }).waitFor() // into the same street
    const less = near.getByRole('button', { name: 'Further away' })
    for (let i = 0; i < 8 && await less.isEnabled(); i++) { await less.click(); await page.waitForTimeout(100) }
    assert.ok(await less.isDisabled(), 'the town has a smallest size')
    await page.mouse.move(box.x + 200, box.y + 160)
    for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 300)
    await page.waitForTimeout(700)
    assert.ok(await near.isVisible(), 'zooming out never leaves the town')
    await near.getByRole('button', { name: 'India, the whole map' }).click()
    await page.getByText('All cities').waitFor()
    await fits(page)
  }))

  test(`${screen}: startsy world: an executive is hired by luck, let go for a price, and hired again`, () => withPage(screen, async (page) => {
    const who = screen === 'phone' ? 'founder6' : 'founder7'
    await giveStartup(who, { biz: 'kitchen', name: `Rasoi ${tag}`, days: 0.003, cash: 5e6 })
    await guided(page)
    await uiLogin(page, `${who}@example.com`)
    await page.goto('/world/admin')
    const row = page.locator('[data-spot="head-1"]'), person = page.getByRole('dialog').filter({ hasText: 'Salary an hour' })
    const hire = async () => { await row.getByRole('button', { name: /^(Hire|Marketing executive: )/ }).click(); await person.getByRole('button', { name: 'Keep' }).click(); await person.waitFor({ state: 'detached' }) }
    await hire()
    await row.getByRole('button').first().click()
    await person.getByRole('button', { name: 'Let go' }).click()
    const sure = page.getByRole('dialog', { name: /^Let .+ go\?$/ })
    await sure.getByText('Notice pay').waitFor()
    await fits(page)
    await sure.getByRole('button', { name: 'Let go' }).click()
    await page.getByText(/ has left\.$/).waitFor()
    const answer = saved(page)
    await hire()
    await row.getByText(/, level \d/).waitFor()
    assert.ok(!(await answer).reset, 'the server draws the same people as this browser')
    await fits(page)
  }))

  test(`${screen}: startsy world with a co-founder: invited for a part, another number agreed on, one startup for both, and they can leave`, () => withPage(screen, async (page) => {
    const [boss, pal, name, skill] = screen === 'phone' ? ['founder0', 'builder6', 'Test Builder 6', 'node'] : ['founder5', 'builder8', 'Test Builder 8', 'seo'] // nobody whose password another test has changed
    await giveStartup(boss, { biz: 'sneakers', name: `Lace ${tag}`, days: 1, cash: 5e7 })
    await giveStartup(pal, { biz: 'pets', name: `Sheru ${tag}`, city: 'leh', days: 1 }) // a startup of their own: it sleeps while they work elsewhere
    await guided(page)
    await uiLogin(page, `${boss}@example.com`)
    const other = await secondPerson(screen, `${pal}@example.com`), theirs = other.page
    await guided(theirs)
    await theirs.goto('/world/friends')
    await theirs.getByRole('heading', { level: 1 }).or(theirs.getByRole('main')).first().waitFor()
    await page.goto('/world/admin')
    await page.getByRole('link', { name: /^Find a co-founder/ }).click()
    await page.getByLabel('Search people').fill(skill)
    await page.getByRole('button', { name: new RegExp(`^${name}`) }).click()
    const sheet = page.getByRole('dialog', { name })
    await sheet.getByLabel('Their part, in percent').fill('10')
    await sheet.getByText(/You keep \d/).waitFor()
    await fits(page)
    await sheet.getByRole('button', { name: 'Invite for 10%' }).click()
    await page.getByRole('listitem').filter({ hasText: name }).getByText('Asked').waitFor()

    await theirs.getByRole('button', { name: 'Answer' }).click() // it came while the game was open
    await theirs.getByText('Your own startup sleeps meanwhile.').waitFor()
    await theirs.getByRole('button', { name: 'Another number' }).click()
    await theirs.getByLabel('Your part, in percent').fill('15')
    await theirs.getByRole('button', { name: 'Ask for 15%' }).click()
    await page.getByRole('link', { name: /^Friends and letters, \d+ waiting/ }).click()
    await page.getByRole('button', { name: 'Answer' }).click()
    await page.getByRole('dialog', { name: `${name} asks for 15%` }).getByRole('button', { name: 'Agree on 15%' }).click()

    await theirs.getByRole('dialog', { name: `You are a co-founder of Lace ${tag}` }).getByRole('button', { name: 'Start' }).click()
    await theirs.waitForURL(`${WEB}/world/product`)
    await page.goto('/world/admin')
    await page.getByText('Co-founder, owns 15%').waitFor()
    await fits(page)
    const pay = async () => { // whoever has a co-founder has to ask
      await page.getByRole('button', { name: 'Pay out', exact: true }).click()
      await page.getByRole('dialog', { name: 'Pay out' }).getByRole('button', { name: 'Ask everyone' }).click()
      await page.getByRole('region', { name: 'Payout' }).getByText(/^Waiting for /).waitFor()
    }
    const asked = theirs.getByRole('region', { name: 'Payout' })
    await theirs.goto('/world/admin')
    await pay()
    await asked.getByRole('button', { name: 'No', exact: true }).click()
    await page.getByRole('button', { name: 'Pay out', exact: true }).waitFor()
    await pay()
    await asked.getByRole('button', { name: 'Yes, pay out' }).click()
    await page.getByRole('region', { name: 'Payout' }).waitFor({ state: 'detached' })
    await theirs.getByText(/are yours, less the income tax\./).first().waitFor({ timeout: 40_000 })
    const colleague = page.getByRole('dialog', { name })
    await page.locator('[data-spot="head-0"]').getByRole('button').first().click() // the founder has the highest part, and so may remove
    await colleague.getByRole('button', { name: 'Part ways' }).click()
    await page.getByRole('dialog', { name: /^Part ways with / }).getByText('You pay').waitFor() // for what they have earned, from the founder's own account
    await fits(page)
    await page.getByRole('button', { name: 'Stay together' }).click()
    await settingsOfTheGame(theirs)
    await theirs.getByRole('button', { name: 'Leave' }).click()
    await theirs.getByRole('dialog', { name: `Leave Lace ${tag}?` }).getByRole('button', { name: 'Leave' }).click()
    await theirs.getByRole('dialog', { name: `Back at Sheru ${tag}` }).getByRole('button', { name: 'Go on' }).click()
    await page.evaluate(() => document.querySelector('.w-mid').scrollTo(0, 0)) // news waits for the top of the page
    await page.getByText(`${name} has left.`).first().waitFor({ timeout: 45_000 }) // one message at a time: it waits for its turn
    await fits(theirs)
    await sideDoor(`/world-crew?email=${boss}@example.com&crew=${pal}@example.com&h=1&part=60`) // now the other one has more than the founder
    await page.goto('/world/admin')
    await page.locator('[data-spot="head-1"]').getByRole('button').first().click()
    await colleague.getByText('For good').waitFor()
    assert.equal(await colleague.getByRole('button', { name: 'Part ways' }).count(), 0, 'the founder has the smaller part')
    assert.deepEqual(other.errors, [], "no errors in the co-founder's console")
    await other.close()
  }))

  test(`${screen}: startsy world: a co-founder has to agree before the founder buys a company`, () => withPage(screen, async (page) => {
    const [boss, pal] = screen === 'phone' ? ['founder6', 'builder5'] : ['founder7', 'builder7']
    await giveStartup(boss, { biz: 'kitchen', name: `Vote ${tag}`, days: 3, cash: 9e9 })
    await sideDoor(`/world-crew?email=${boss}@example.com&crew=${pal}@example.com&h=1&part=10`)
    await guided(page)
    await uiLogin(page, `${boss}@example.com`)
    const other = await secondPerson(screen, `${pal}@example.com`), theirs = other.page, vote = theirs.getByRole('region', { name: 'Your vote' })
    await guided(theirs)
    await theirs.goto('/world/friends')
    await theirs.getByRole('dialog', { name: `You are a co-founder of Vote ${tag}` }).getByRole('button', { name: 'Start' }).click()
    await theirs.waitForURL(`${WEB}/world/marketing`)
    await page.goto('/world/finance')
    await page.getByRole('link', { name: /Buy a company/ }).or(page.getByRole('button', { name: /Buy a company/ })).first().click()
    const ask = async () => {
      await page.getByRole('listitem').filter({ hasText: 'You can buy it now' }).getByRole('button').first().click()
      await page.getByRole('dialog', { name: /^Buy / }).getByRole('button', { name: /^Ask to buy for/ }).click()
      await page.getByText('Waiting for every co-founder to say yes. They have three days.').waitFor()
      await theirs.goto('/world/friends')
      await vote.getByText(/ pays\. You (get|have not earned) /).waitFor()
    }
    await ask()
    await fits(page)
    await fits(theirs)
    await vote.getByRole('button', { name: 'No', exact: true }).click()
    await vote.waitFor({ state: 'detached' })
    await page.getByText('Waiting for every co-founder to say yes. They have three days.').waitFor({ state: 'detached' })
    await ask()
    await vote.getByRole('button', { name: 'Yes', exact: true }).click()
    await page.getByRole('dialog', { name: / is yours$/ }).waitFor({ timeout: 45_000 })
    assert.deepEqual(other.errors, [], "no errors in the co-founder's console")
    await apiCall(await apiLogin(`${pal}@example.com`), '/world/job/end', {}) // other tests need them free
    await other.close()
  }))

  test(`${screen}: startsy world: a founder offers the startsy fund their own money for a part of the company`, () => withPage(screen, async (page) => {
    const who = screen === 'phone' ? 'builder3' : 'builder4'
    await giveStartup(who, { biz: 'payments', name: `Billi ${tag}`, city: 'surat', days: 3, purse: 5e7 })
    await guided(page)
    await uiLogin(page, `${who}@example.com`)
    await page.goto('/world/finance')
    await page.getByText('Who owns it').click()
    await page.getByRole('button', { name: 'Buy back' }).click()
    const sheet = page.getByRole('dialog', { name: 'Buy back from the startsy fund' })
    await sheet.getByRole('textbox', { name: /^Part in %/ }).fill('99')
    await sheet.getByText(/^They can sell .+ at most/).waitFor()
    await sheet.getByRole('textbox', { name: /^Part in %/ }).fill('1')
    await sheet.getByRole('textbox', { name: 'Money' }).fill('1')
    await fits(page)
    await sheet.getByRole('button', { name: /^Offer/ }).click()
    await page.getByText('Asked', { exact: true }).waitFor()
    await page.goto('/world/finance/funding')
    await page.getByRole('heading', { name: 'Your offer is with the startsy fund' }).waitFor()
    await fits(page)
  }))

  test(`${screen}: the owner of startsy world: a flood reaches an open game and is taken back, the startsy fund is asked and offers something else`, () => withPage(screen, async (page) => {
    const who = screen === 'phone' ? 'builder7' : 'builder9'
    await giveStartup(who, { biz: 'sneakers', name: `Solemate ${tag}`, city: 'kochi', days: 1, cash: 5e7 })
    const other = await secondPerson(screen, `${who}@example.com`)
    await guided(other.page)
    await other.page.goto('/world/finance/funding')
    const round = other.page.locator('[data-spot="round"]')
    await round.first().waitFor()
    const licence = round.getByRole('button', { name: 'Get it' })
    if (await licence.count()) { // only a registered company
      await licence.click()
      await other.page.getByRole('button', { name: /: [\d,]+ S bills$/ }).first().click()
      await other.page.getByRole('navigation', { name: 'Pages of the game' }).getByRole('link', { name: 'Finance' }).click()
    }
    await other.page.getByRole('button', { name: /^Ask for / }).click({ timeout: 90_000 })
    await other.page.getByRole('heading', { name: /^With the startsy fund since/ }).waitFor()

    await uiLogin(page, ADMIN)
    await page.goto('/admin/world/control?at=kochi')
    await page.getByRole('button', { name: /^Calamity/ }).click()
    await page.getByRole('button', { name: 'Flood', exact: true }).click()
    await page.getByRole('button', { name: 'Preview' }).click()
    await page.getByRole('dialog', { name: 'Flood' }).getByText('Each business').waitFor() // what it would do, before it starts
    await page.getByRole('button', { name: 'Start it' }).click()
    const flood = other.page.getByRole('button', { name: /^Flood/ })
    await flood.click()
    await other.page.getByRole('dialog', { name: /^(Flood|Going on now)$/ }).filter({ hasText: 'Flood' }).getByRole('button', { name: 'Close', exact: true }).last().click() // a list when something else is on too
    await fits(page)
    await page.getByRole('listitem').filter({ hasText: 'Flood' }).getByRole('button', { name: 'End it' }).click()
    await flood.waitFor({ state: 'detached' })

    await page.getByRole('button', { name: /^Decisions/ }).click() // how much a decision can hurt
    await page.getByRole('dialog', { name: 'Decisions' }).getByRole('button', { name: 'Hard', exact: true }).click()
    await fits(page)
    await page.getByRole('button', { name: 'Change it' }).click()
    await page.getByText('Decisions: hard from now on.').waitFor()
    await page.getByRole('listitem').filter({ hasText: 'Decisions: hard' }).getByRole('button', { name: 'End it' }).click()
    await page.getByRole('button', { name: /^Decisions\s*Usual/ }).waitFor()
    if (screen === 'phone') { // a message shows at the top of a page only, and is gone when one scrolls down
      const said = other.page.locator('.w-toast', { hasText: 'A word' }), roll = (y) => other.page.evaluate((y) => document.querySelector('.w-mid').scrollTo(0, y), y), say = () => other.page.evaluate(async () => (await import('/src/world/store.js')).soon({ say: 'A word' }))
      await roll(0); await say(); await said.waitFor({ timeout: 3000 }) // at once, also when news has waited for the top of the page
      await roll(200); await said.waitFor({ state: 'detached', timeout: 2000 })
      await roll(0)
    }

    await page.getByRole('navigation', { name: 'startsy world' }).getByRole('link', { name: /^Fund/ }).click()
    const card = page.locator('section').filter({ hasText: `Solemate ${tag}` })
    await card.getByRole('button', { name: 'Counter offer' }).click()
    await choose(card, /^Counted in/, 'lakh')
    await card.getByRole('textbox', { name: 'Money' }).fill('50')
    await card.getByRole('textbox', { name: /^Part in %/ }).fill('30')
    await card.getByLabel('A note to them').fill('Win a second city first.')
    await fits(page)
    await card.getByRole('button', { name: /^Offer / }).click()
    await page.getByText('Answered before').waitFor()
    await other.page.getByRole('heading', { name: /^The startsy fund offers/ }).waitFor() // it comes to the open page
    await other.page.getByText('Win a second city first.').first().waitFor()
    await other.page.getByRole('button', { name: 'Counter offer' }).click() // the founder names numbers of their own, and the fund answers again
    await other.page.getByRole('textbox', { name: 'Money' }).fill('60')
    await other.page.getByRole('textbox', { name: /^Part in %/ }).fill('25')
    await fits(other.page)
    await other.page.getByRole('button', { name: /^Offer 25% for / }).click()
    await other.page.getByRole('heading', { name: /^With the startsy fund since/ }).waitFor()
    await card.getByText(/^They answer: /).waitFor() // it comes to the open page too
    await card.getByText('The talk so far').click()
    await fits(page)
    await card.getByRole('button', { name: 'Counter offer' }).click()
    await card.getByRole('textbox', { name: /^Part in %/ }).fill('28')
    await card.getByRole('button', { name: /^Offer / }).click()
    await other.page.getByRole('heading', { name: /^The startsy fund offers .*28%/ }).waitFor()
    await other.page.getByRole('button', { name: 'Take it' }).click()
    await other.page.getByText('Closed rounds').waitFor()
    await fits(other.page)

    await page.goto('/admin/world') // a city on the map, then from a number to the startups behind it, to one of them
    await page.getByRole('button', { name: 'Delhi', exact: true }).click()
    await page.getByRole('button', { name: 'Change things' }).waitFor()
    await page.getByRole('main').getByRole('link', { name: /^Startups\s*\d/ }).click()
    await page.getByRole('link', { name: new RegExp(`Solemate ${tag}`) }).first().click()
    await page.getByRole('heading', { name: `Solemate ${tag}` }).waitFor()
    await fits(page)
    assert.deepEqual(other.errors, [], "no errors in the founder's console")
    await other.close()
  }))

  test(`${screen}: startsy world below zero: where the money goes, bankrupt when it is too far below, and a new start`, () => withPage(screen, async (page) => {
    const who = screen === 'phone' ? 'founder1' : 'founder0' // nobody whose password another test has changed
    await giveStartup(who, { biz: 'snacks', name: `Chaat ${tag}`, city: 'indore', days: 0.3, red: 0.9 }) // so far on the way from zero to where S Bank closes it
    await guided(page)
    await uiLogin(page, `${who}@example.com`)
    await page.goto('/world')
    await page.getByRole('region', { name: 'Your next goal' }).getByRole('button', { name: 'Why' }).click()
    const why = page.getByRole('dialog', { name: /^You (lose|make) / })
    await why.waitFor()
    await fits(page)
    await why.getByRole('button', { name: 'Close' }).click()
    const over = page.getByRole('dialog', { name: `Chaat ${tag} is bankrupt` })
    await over.getByRole('heading', { name: 'What went wrong' }).waitFor({ timeout: 90_000 })
    await fits(page)
    await over.getByRole('button', { name: 'Start another business' }).click()
    await page.getByRole('heading', { name: 'What do you want to build?' }).waitFor()
    await openStartup(page, { biz: 'Cloud kitchen', city: 'pune', name: `Again ${tag}` })
  }))

  test(`${screen}: startsy world: money of your own, a car bought, found in the city and posted on startsy`, () => withPage(screen, async (page) => {
    const who = screen === 'phone' ? 'founder8' : 'founder9'
    await giveStartup(who, { biz: 'snacks', name: `Kulfi ${tag}`, city: 'mumbai', days: 1, cash: 9e8 })
    await guided(page)
    await uiLogin(page, `${who}@example.com`)
    await page.goto('/world/life')
    await page.getByRole('button', { name: 'Take money out' }).click()
    const take = page.getByRole('dialog', { name: 'Pay out' }) // on their own it is a tap
    await take.getByRole('button', { name: 'All', exact: true }).click()
    await take.getByRole('button', { name: /^Pay out / }).click()
    await take.waitFor({ state: 'detached' })
    await page.getByRole('main').locator('ul').last().getByRole('button').first().click() // the first car
    const window_ = page.getByRole('dialog')
    const answer = saved(page)
    await window_.getByRole('button', { name: /^Buy for / }).click()
    await page.getByRole('dialog', { name: 'It is yours' }).waitFor()
    await fits(page)
    await window_.getByRole('button', { name: 'Post on startsy' }).click()
    const words = await page.getByLabel('The words of your post').inputValue()
    assert.match(words, /Mine now/)
    await page.getByRole('button', { name: 'Post it on startsy' }).click()
    await page.getByText('Posted on startsy.').waitFor()
    await window_.getByRole('button', { name: 'Close', exact: true }).click()
    assert.ok(!(await answer).reset, 'the server agrees')
    await page.getByRole('main').getByRole('button', { name: /./ }).filter({ has: page.locator('canvas') }).first().waitFor()
    await page.getByRole('region', { name: 'Yours' }).getByRole('button', { name: /Mumbai, 1 of 1/ }).click()
    await page.getByRole('button', { name: /^See it in / }).click()
    await page.getByRole('img', { name: /^Mumbai, a living town with/ }).waitFor()
    await fits(page)
    const pal = screen === 'phone' ? 'builder5' : 'builder6' // and one as a present
    await page.getByRole('main').locator('ul').last().getByRole('button').first().click()
    await page.getByRole('button', { name: 'Buy as a gift' }).click()
    await page.getByLabel('Search people').fill(pal)
    await page.getByText(`@${pal}`).or(page.getByRole('dialog').getByText(/^Runs /)).first().waitFor()
    await page.waitForTimeout(700)
    await fits(page)
    await page.getByRole('dialog', { name: 'Who is it for?' }).getByRole('listitem').first().getByRole('button').first().click()
    await page.getByText(/: on its way to /).waitFor()
    await page.waitForResponse((x) => /"path":"\/world\/sync"/.test(x.request().postData()), { timeout: 45_000 })
    await page.goto('/home')
    await page.getByText(words.slice(0, 40), { exact: false }).first().waitFor()
  }))

  test(`${screen}: startsy world: a casino in Goa: bought, one night with three decisions, and how full it was`, () => withPage(screen, async (page) => {
    const who = screen === 'phone' ? 'founder2' : 'builder3', name = `Court ${tag}`.slice(0, 20)
    await giveStartup(who, { biz: 'snacks', name: `Poha ${tag}`, city: 'panaji', days: 2, purse: 9e9 })
    await guided(page)
    await uiLogin(page, `${who}@example.com`)
    await page.goto('/world/life')
    await page.getByRole('button', { name: /^Casinos.*From/ }).click()
    await page.getByRole('button', { name: screen === 'phone' ? /The Palm Court/ : /Lantern Fort/ }).click()
    await page.getByLabel('Its name').fill(name)
    await page.getByRole('button', { name: /^Buy for/ }).click()
    await page.getByRole('heading', { name }).waitFor()
    await page.getByRole('button', { name: 'Open the doors' }).click()
    for (let n = 0; n < 3; n++) { await page.locator('section.on button').first().click({ timeout: 25_000 }); await page.locator('section.on').waitFor({ state: 'detached' }) }
    const end = page.getByRole('dialog', { name: /fullest|place/ })
    await end.waitFor({ timeout: 25_000 })
    await fits(page)
    await end.getByRole('button', { name: 'Back to the house' }).click()
    await page.getByText(/^[01] of 1 nights won/).waitFor()
  }))

  for (const [v, card, thing, pick, hours, over, line] of [['film', /^Film studio.*From/, /^Small film/, 'Comedy', 5, 'Premiere', /^(A record|A hit|It ran|A flop)|weeks/], ['space', /^Spaceport.*From/, /^Weather cube/, null, 2, 'Launch', /orbit|fell into the sea/], ['dives', /^Treasure dives.*From/, /^The reef/, null, 3, 'Bring it up', /, from between the corals/], ['gems', /^Diamond house.*From/, /^Clear stone/, 'Oval', 6, 'Look at it', /light from every side|wrong cut/]]) {
    test(`${screen}: startsy world: ${v}: paid for, waited for, looked at`, () => withPage(screen, async (page) => {
      const who = screen === 'phone' ? 'founder2' : 'builder3'
      await giveStartup(who, { biz: 'snacks', name: `Poha ${tag}`, city: 'surat', days: 2, purse: 9e9 })
      await guided(page)
      await uiLogin(page, `${who}@example.com`)
      await page.goto('/world/life')
      await page.getByRole('button', { name: card }).click()
      await page.getByRole('region').getByRole('button', { name: thing }).click()
      await fits(page)
      if (pick) await page.getByRole('button', { name: pick, exact: true }).click()
      await page.getByRole('button', { name: /^Pay / }).click()
      await page.getByRole('button', { name: /^Ready in/ }).waitFor()
      await sideDoor(`/world-team?email=${who}@example.com&id=${v}&hours=${hours}`)
      await page.reload()
      await page.getByRole('button', { name: over, exact: true }).click()
      await page.getByRole('dialog').getByText(line).waitFor()
      await fits(page)
      await page.getByRole('dialog').getByRole('button', { name: /^(Good|Keep and show it)$/ }).click()
      await page.getByRole('dialog').waitFor({ state: 'detached' })
    }))
  }

  test(`${screen}: startsy world: the auction: a bid, the hammer, and the piece is there; a company's name on a stadium`, () => withPage(screen, async (page) => {
    const n = screen === 'phone' ? 0 : 1, who = ['founder5', 'founder1'][n]
    await giveStartup(who, { biz: 'snacks', name: `Poha ${tag}`, city: 'kolkata', days: 2, purse: 9e10 })
    await guided(page)
    await uiLogin(page, `${who}@example.com`)
    await page.goto('/world/life')
    await page.getByRole('button', { name: /^Art auction Kolkata/ }).click()
    await page.getByRole('button', { name: '+40%' }).click()
    await fits(page)
    await page.getByRole('button', { name: /^Bid/ }).click()
    await page.getByText('You are in front', { exact: true }).waitFor()
    await sideDoor(`/world-team?email=${who}@example.com&id=art&hours=12`)
    await page.reload()
    await page.getByRole('heading', { name: /^Your pieces/ }).waitFor()
    await fits(page)
    await page.goto(`/world/place/${['cricket', 'track'][n]}`)
    await page.getByText('Naming rights').click({ position: { x: 8, y: 8 } }) // beside the small i
    await page.getByRole('button', { name: /^Pay/ }).click()
    await page.getByText('Your company, for everybody to read.').waitFor()
    await fits(page)
    await page.goto('/world/india')
    await page.getByText('All cities').click()
    await choose(page, 'Go to a city', ['Mumbai', 'Shillong'][n])
    await page.getByRole('img', { name: new RegExp(`living town.*${['Cricket stadium', 'Race track'][n]}, with the name of Poha ${tag}`) }).waitFor()
    await page.locator('.w-near').getByRole('button', { name: ['Cricket stadium', 'Race track'][n] }).click() // the town shows it as a whole, and a tap on it opens its page
    await page.waitForTimeout(1500)
    const town = await page.locator('.w-near').boundingBox()
    await page.mouse.click(town.x + town.width / 2, town.y + town.height / 2)
    await page.waitForURL(`**/world/place/${['cricket', 'track'][n]}`)
  }))

  for (const [v, card, first, start] of [['boats', /^Snake boats.*From/, [/Backwater Arrow/, /Lotus Crew/], 'Race'], ['rally', /^Mountain rally.*From/, [/Glacier Blue/, /Red Pass/], 'Drive']]) {
    test(`${screen}: startsy world: ${v}: a team of one's own, one race with three decisions`, () => withPage(screen, async (page) => {
      const n = screen === 'phone' ? 0 : 1, who = ['founder5', 'founder1'][n], name = `${v} ${tag}`.slice(0, 20)
      await giveStartup(who, { biz: 'snacks', name: `Poha ${tag}`, city: 'kochi', days: 2, purse: 9e9 })
      await guided(page)
      await uiLogin(page, `${who}@example.com`)
      await page.goto('/world/life')
      await page.getByRole('button', { name: card }).click()
      await page.getByRole('button', { name: first[n] }).click()
      await page.getByLabel('Its name').fill(name)
      await page.getByRole('button', { name: /^Buy for/ }).click()
      await page.getByRole('heading', { name }).waitFor()
      await page.getByRole('button', { name: start, exact: true }).click()
      for (let k = 0; k < 3; k++) { await page.locator('section.on button').first().click({ timeout: 25_000 }); await page.locator('section.on').waitFor({ state: 'detached' }) }
      const end = page.getByRole('dialog', { name: /won|place/ })
      await end.waitFor({ timeout: 25_000 })
      await fits(page)
      await end.getByRole('button', { name: /^Back to the/ }).click()
      await page.getByText(/^[01] of 1 (races|stages) won/).waitFor()
    }))
  }

  test(`${screen}: startsy world: the zoo: an animal bought and named, collected, fed, and sold`, () => withPage(screen, async (page) => {
    const phone = screen === 'phone', who = phone ? 'founder2' : 'builder3', name = `Moti ${tag}`.slice(0, 20), email = `${who}@example.com`
    await giveStartup(who, { biz: 'snacks', name: `Chana ${tag}`, city: 'pune', days: 2, purse: 9e9 })
    await guided(page)
    await uiLogin(page, email)
    await page.goto('/world/life')
    await page.getByRole('button', { name: /^Zoo.*From/ }).click()
    await page.getByRole('button', { name: /^Lion/ }).click()
    await page.getByLabel('Its name').fill(name)
    await page.getByRole('button', { name: /^Pay/ }).click()
    await page.getByRole('button', { name }).first().waitFor()
    await sideDoor(`/world-team?email=${email}&id=zoo&hours=48`)
    await page.reload()
    await page.getByRole('button', { name: 'Collect' }).click()
    await page.getByText(/on your own account/).waitFor()
    await page.getByRole('button', { name: /^Feed/ }).click()
    await page.getByText('Everybody has eaten well.').waitFor()
    await fits(page)
    await page.getByRole('button', { name }).first().click()
    await page.getByRole('dialog', { name }).getByRole('button', { name: /^Sell for/ }).click()
    await page.getByText(/^Sold for/).waitFor()
  }))

  test(`${screen}: startsy world: a team in a stadium: bought from Life, one match with its score, and the result`, () => withPage(screen, async (page) => {
    const phone = screen === 'phone', who = phone ? 'founder5' : 'founder1', name = `Eleven ${tag}`.slice(0, 20)
    await giveStartup(who, { biz: 'snacks', name: `Momo ${tag}`, city: 'mumbai', days: 2, purse: 9e9 })
    await guided(page)
    await uiLogin(page, `${who}@example.com`)
    await page.goto('/world/life')
    await page.getByRole('button', { name: phone ? /^Cricket stadium.*(From|ready)/ : /^Football stadium.*(From|ready)/ }).click()
    await page.getByRole('button', { name: phone ? /Gomti Tigers/ : /Nawab Nights/ }).click()
    await page.getByLabel('Its name').fill(name)
    await page.getByRole('button', { name: /^Buy for/ }).click()
    await page.getByRole('heading', { name }).waitFor()
    await page.getByText('Next', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await page.getByLabel('The score').waitFor()
    for (let n = 0; n < 3; n++) { await page.locator('section.on button').first().click({ timeout: 25_000 }); await page.locator('section.on').waitFor({ state: 'detached' }) }
    const end = page.getByRole('dialog', { name: /You have won|A draw|Lost this time/ })
    await end.waitFor({ timeout: 25_000 })
    await fits(page)
    await end.getByRole('button', { name: 'Back to the team' }).click()
    await page.getByText(/^[01] of 1 matches won/).waitFor()
  }))
  test(`${screen}: startsy world: a racing team in Shillong: bought, trained, one race, the table, and on its founder's page`, () => withPage(screen, async (page) => {
    const who = screen === 'phone' ? 'founder5' : 'founder1', team = screen === 'phone' ? 'Titan Ring' : 'Monochrome', name = `Hill ${tag}`.slice(0, 20)
    await giveStartup(who, { biz: 'snacks', name: `Momo ${tag}`, city: 'shillong', days: 2, purse: 9e9 })
    await guided(page)
    await uiLogin(page, `${who}@example.com`)
    await page.goto('/world/life')
    await page.getByRole('button', { name: /^Race track.*From/ }).click()
    await page.waitForURL(/place\/track/)
    await fits(page)
    await page.getByRole('button', { name: new RegExp(team) }).click()
    await page.getByLabel('Its name').fill(name)
    await page.getByRole('button', { name: /^Buy for/ }).click()
    await page.getByRole('heading', { name }).waitFor()
    await page.getByRole('button', { name: /^Engine, 3 better/ }).click()
    await page.getByText('Sell for').waitFor()
    await page.getByRole('button', { name: 'Race', exact: true }).click()
    for (let n = 0; n < 3; n++) { await page.locator('section.on button').first().click({ timeout: 25_000 }); await page.locator('section.on').waitFor({ state: 'detached' }) }
    const end = page.getByRole('dialog', { name: /place$|You have won/ })
    await end.waitFor({ timeout: 25_000 })
    await fits(page)
    await end.getByRole('button', { name: 'Back to the garage' }).click()
    await page.getByText(/^[01] of 1 races won/).waitFor()
    await page.goto('/world/me')
    await page.getByRole('link', { name: new RegExp(name) }).waitFor()
  }))
  test(`${screen}: startsy world: one founder buys another's company`, () => withPage(screen, async (page) => {
    const [boss, seller] = screen === 'phone' ? ['founder3', 'builder1'] : ['founder4', 'builder0']
    await giveStartup(boss, { biz: 'kitchen', name: `Big ${tag}`, city: 'surat', days: 14, cash: 1e14 })
    await giveStartup(seller, { biz: 'snacks', name: `Small ${tag}`, city: 'surat', days: 0.5, cash: 1e5 })
    await guided(page)
    await uiLogin(page, `${boss}@example.com`)
    const other = await secondPerson(screen, `${seller}@example.com`), theirs = other.page
    await guided(theirs)
    await theirs.goto('/world/friends')
    await theirs.getByRole('main').waitFor()
    await page.goto('/world/finance')
    await page.getByRole('link', { name: /^Buy a company/ }).waitFor()
    await fits(page)
    await page.getByRole('link', { name: /^Buy a company/ }).click()
    await page.getByRole('heading', { name: 'All companies' }).waitFor()
    await page.getByRole('main').getByRole('listitem').first().waitFor() // the list in Deals
    await fits(page)
    await page.goto(`/world/s/${seller}`)
    await page.getByRole('button', { name: 'Buy this company' }).click()
    const offer = page.getByRole('dialog', { name: `Buy Small ${tag}` })
    await offer.getByRole('button', { name: /^Offer / }).click() // taken back, from the list and from the company's own window, and made again
    await offer.waitFor({ state: 'detached' })
    await page.goto('/world/finance')
    await page.getByRole('link', { name: /^Buy a company/ }).click()
    await fits(page)
    await page.getByRole('region', { name: 'Your offer' }).getByRole('button', { name: 'Cancel offer' }).click()
    await page.getByRole('region', { name: 'Your offer' }).waitFor({ state: 'detached' })
    await page.goto(`/world/s/${seller}`)
    await page.getByRole('button', { name: 'Buy this company' }).click()
    await offer.getByRole('button', { name: /^Offer / }).click()
    await offer.waitFor({ state: 'detached' })
    await page.getByRole('button', { name: 'Buy this company' }).click()
    await offer.getByRole('button', { name: 'Cancel offer' }).waitFor()
    await fits(page)
    await offer.getByRole('button', { name: 'Cancel offer' }).click()
    await offer.getByRole('textbox').fill('Your snacks belong in my kitchens.')
    await offer.getByRole('button', { name: /^Offer / }).click()
    await offer.waitFor({ state: 'detached' })
    await fits(page)

    await theirs.getByRole('heading', { name: new RegExp(`wants to buy Small ${tag}`) }).waitFor()
    await theirs.getByText('Your snacks belong in my kitchens.').first().waitFor()
    await fits(theirs)
    await theirs.getByRole('button', { name: 'Reply' }).click() // only words, the price stays
    await theirs.getByRole('dialog').getByRole('textbox').fill('Will my people stay?')
    await fits(theirs)
    await theirs.getByRole('button', { name: 'Send the note' }).click()
    await page.goto('/world/friends')
    await page.getByText('Will my people stay?').first().waitFor()
    await page.getByRole('button', { name: 'Reply' }).click()
    await page.getByRole('dialog').getByRole('textbox').fill('All of them.')
    await page.getByRole('button', { name: 'Send the note' }).click()
    await theirs.goto('/world/friends')
    await theirs.getByText('All of them.').first().waitFor()
    await theirs.getByRole('button', { name: /^Sell for / }).click()
    await theirs.getByRole('dialog', { name: `Sell Small ${tag}?` }).getByRole('button', { name: /^Sell for / }).click()
    await theirs.getByRole('dialog', { name: new RegExp(`has bought Small ${tag}`) }).waitFor({ timeout: 60_000 })
    await fits(theirs)
    await page.getByRole('dialog', { name: `Small ${tag} is yours` }).getByRole('button', { name: 'Switch to it' }).click({ timeout: 60_000 })
    await page.getByText(`You run Small ${tag} now.`).waitFor()
    await page.goto('/world/admin')
    await page.getByRole('heading', { name: 'Your other companies' }).waitFor()
    await fits(page)
    await page.getByRole('button', { name: `Switch to Big ${tag}` }).click()
    await page.getByText(`You run Big ${tag} now.`).waitFor()
    await page.goto('/world/admin')
    await page.getByRole('button', { name: `Switch to Small ${tag}` }).waitFor()
    await page.goto('/world/ranks?of=city&city=surat') // both stand in the rankings, and the one that waits has a page
    await page.getByRole('link', { name: new RegExp(`Big ${tag}`) }).first().waitFor()
    await page.getByRole('link', { name: new RegExp(`Small ${tag}`) }).last().click()
    await page.getByRole('button', { name: 'Switch to it' }).waitFor()
    await fits(page)
    const [city, firm] = screen === 'phone' ? ['prayagraj', 'Sangam Fix'] : ['guwahati', 'First Flush Films'] // one of the game's comes with the licences it needs
    await page.goto(`/world/s/game-${city}`)
    await page.getByRole('button', { name: 'Buy this company' }).click()
    await page.getByRole('dialog', { name: `Buy ${firm}` }).getByRole('button', { name: /^Buy for / }).click()
    await page.getByRole('dialog', { name: `${firm} is yours` }).getByRole('button', { name: 'Switch to it' }).click({ timeout: 60_000 })
    await page.waitForURL(/\/world\/?$/) // the news of the company may cover "You run ... now"
    await page.goto('/world/admin/licences')
    await page.getByRole('listitem').filter({ hasText: 'Private limited company' }).getByText('Yours').waitFor()
    await fits(page)
    assert.deepEqual(other.errors, [], "no errors in the seller's console")
    await other.close()
  }))

  test(`${screen}: founder or builder, never both: whoever has both from before picks one in Settings, and can switch`, () => withPage(screen, async (page) => {
    await uiLogin(page, 'founder4@example.com')
    for (const [role, other] of [['Builder', 'Founder'], ['Founder', 'Builder']]) {
      await page.goto('/settings')
      await page.getByRole('radio', { name: new RegExp(`^${role}`) }).check()
      await page.getByRole('button', { name: 'Save changes' }).click()
      await page.getByRole('status').getByText(/./).first().waitFor()
      await page.reload()
      assert.equal(await page.getByRole('radio', { name: new RegExp(`^${role}`) }).isChecked(), true)
      assert.equal(await page.getByRole('radio', { name: new RegExp(`^${other}`) }).isChecked(), false)
    }
  }))

  test(`${screen}: while the server wakes up: the waiting place, Dot's stall, and straight on to the page`, () => withPage(screen, async (page) => {
    await uiLogin(page, 'founder9@example.com')
    const asleep = async () => { // whatever is asked now waits until the server is up
      let wake
      const up = new Promise((r) => { wake = r })
      await page.unrouteAll({ behavior: 'ignoreErrors' })
      await page.route('**/web/v1/**', async (r) => { await up; await r.continue().catch(() => {}) })
      await page.reload({ waitUntil: 'commit' })
      return wake
    }
    const place = page.getByRole('dialog')
    let wake = await asleep()
    await place.getByRole('heading', { name: 'startsy is waking up' }).waitFor()
    await place.getByText('This is a pilot on a small free server.').waitFor()
    wake() // whoever only watched goes on by themselves
    await place.getByRole('heading', { name: 'startsy is up' }).waitFor()
    await place.waitFor({ state: 'hidden' })
    await page.getByRole('article').first().waitFor()

    wake = await asleep()
    await place.getByRole('button', { name: 'Help Dot at his chai stall' }).click()
    for (let served = 0; served < 2;) {
      const wants = await place.getByRole('img', { name: /^Wants/ }).first().getAttribute('aria-label')
      const money = await place.locator('p.tnum.text-2xl').innerText()
      await place.getByRole('button', { name: new RegExp(`^${wants.match(/^Wants (\w+)/)[1]}`) }).click()
      if ((await place.locator('p.tnum.text-2xl').innerText()) !== money) served++
    }
    wake() // whoever plays is not pulled out of it
    await place.getByRole('heading', { name: 'startsy is up' }).waitFor()
    await page.waitForTimeout(1500)
    await place.getByRole('button', { name: 'Go on' }).click()
    await place.waitFor({ state: 'hidden' })
    await page.getByRole('article').first().waitFor()

    wake = await asleep()
    await place.getByRole('button', { name: 'Close' }).click() // closed by hand: from then on only a note, and the game if they want it
    await page.getByText('startsy is waking up. The small free server of this pilot needs about a minute.').waitFor()
    await page.getByRole('button', { name: 'Play meanwhile' }).click()
    await place.getByRole('heading', { name: 'startsy is waking up' }).waitFor()
    wake()
    await place.waitFor({ state: 'hidden' })
  }))

  test(`${screen}: a page file that is lost on the way is asked for again, and a page of the game that breaks leaves the rest alone`, () => withPage(screen, async (page, errors) => {
    const who = screen === 'phone' ? 'builder4' : 'builder5'
    const { stage } = await giveStartup(who, { biz: 'snacks', name: `Bhel ${tag}`, days: 1 })
    await uiLogin(page, `${who}@example.com`)
    let lost = 0
    await page.route(/\/src\/world\/Game\.jsx/, (r) => (lost < 3 ? (lost++, r.abort()) : r.continue()))
    await page.goto('/world/india')
    const now = page.getByRole('button', { name: new RegExp(`^Your stage: .*, ${stage + 1} of 10`) }) // the stage is on every page
    await now.waitFor()
    assert.equal(lost, 3, 'the file was lost three times before it came')

    await page.route(/\/w$/, (r) => (/ranks/.test(r.request().postData() || '') ? r.fulfill({ json: { list: [{ id: 'x', stage: 99 }], of: 1 }, headers: { 'access-control-allow-origin': '*' } }) : r.continue()))
    await page.getByRole('link', { name: 'Ranks' }).click()
    await page.getByText('Something on this page broke').waitFor()
    await now.click()
    await page.getByRole('dialog', { name: 'From day one to the IPO' }).getByRole('button', { name: 'Close', exact: true }).click()
    await page.getByRole('link', { name: 'India' }).click()
    await page.getByText('All cities').waitFor()
    assert.equal(await page.getByText('Something on this page broke').count(), 0)
    errors.length = 0 // both were on purpose
  }))

  test(`${screen}: a server that is starting again signs nobody out`, () => withPage(screen, async (page) => {
    await uiLogin(page, 'builder9@example.com')
    let asked = 0
    await page.route('**/auth/refresh', (r) => (++asked < 3 ? r.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' }, json: { error: 'Starting.' } }) : r.continue()))
    await page.reload()
    await page.getByRole('article').first().waitFor()
    assert.equal(asked, 3)
    assert.match(page.url(), /\/home/)
  }))

  test(`${screen}: Search: Settings in the corner, a level of the game round, the ranking, finding and following people`, () => withPage(screen, async (page) => {
    const me = screen === 'phone' ? 'builder5@example.com' : 'founder6@example.com'
    await uiLogin(page, me)
    await page.getByRole('link', { name: 'Settings' }).first().click()
    await page.waitForURL(WEB + '/settings')
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Search' }).last().click()
    await page.waitForURL(WEB + '/search')
    await page.getByRole('heading', { name: 'Level up' }).waitFor()
    await page.getByRole('button', { name: /^Level 2, Medium, locked$/ }).waitFor()
    await page.getByRole('button', { name: 'Play level 1' }).click()
    for (let i = 0; i < 5; i++) {
      await page.getByText(`Situation ${i + 1} of 5`).waitFor()
      await page.locator('ul button[aria-pressed]').first().click()
      await page.getByRole('button', { name: i < 4 ? 'Next' : 'See result', exact: true }).click()
    }
    await page.getByText(/passes the level|passed/).first().waitFor()
    await page.getByRole('button', { name: 'All levels' }).click()
    await page.getByRole('heading', { name: 'Ranking' }).waitFor()
    await page.getByLabel('Search people').fill('test founder 3')
    await page.getByText('1 person').waitFor()
    await page.getByRole('button', { name: 'Follow' }).first().click()
    await page.getByRole('button', { name: 'Following' }).first().waitFor()
  }))

  test(`${screen}: Dot says hello on one page, by source, different each time`, () => withPage(screen, async (page) => {
    const box = page.getByRole('dialog', { name: /Dot/ })
    const said = []
    for (let i = 0; i < 3; i++) { // the dev copy draws two lines a visit (StrictMode), and there are six greetings
      await page.goto('/?intro=first&utm_source=instagram')
      await box.getByRole('button', { name: 'Join startsy' }).waitFor()
      await box.getByRole('button', { name: 'Just looking' }).waitFor()
      const [title, line] = await box.locator('[aria-live] p').allInnerTexts()
      assert.match(title, /Instagram/)
      said.push(title, line)
    }
    assert.equal(new Set(said).size, 6, 'never the same')
    await box.getByRole('button', { name: 'Just looking' }).click()
    await box.waitFor({ state: 'detached' })
  }))

  test(`${screen}: follow from a profile, Following feed, message live, delete and report`, () => withPage(screen, async (page) => {
    const [a, b] = screen === 'phone' ? ['founder8', 'founder0'] : ['founder9', 'founder1']
    const bName = `Test Founder ${b.at(-1)}`
    page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'spam' : undefined))
    await uiLogin(page, `${a}@example.com`)
    await page.goto(`/u/${b}`)
    await page.getByRole('heading', { name: bName }).waitFor()
    await page.getByRole('button', { name: 'Follow', exact: true }).click()
    await page.getByRole('button', { name: `Unfollow ${bName}` }).waitFor()
    await page.getByRole('link', { name: /^1 follower$/ }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Message' }).count(), 0, 'no messaging until they follow back')

    // Following feed shows b's posts.
    const bToken = await apiLogin(`${b}@example.com`)
    await apiCall(bToken, '/posts', { type: 'post', body: `Followed post ${tag}` })
    await page.goto('/home')
    const chip = page.getByRole('button', { name: 'Following', exact: true })
    const box = await chip.boundingBox()
    assert.ok(box.x >= 0 && box.x + box.width <= screens[screen].viewport.width, 'Following filter fully on screen')
    await chip.click()
    // the post's own text (a paragraph), not its line in "Waiting for a reply"
    await page.locator('p', { hasText: `Followed post ${tag}` }).waitFor()

    await apiDo(bToken, 'POST', `/users/${a}/follow`)
    await page.goto(`/u/${b}`)
    await page.getByText('Follows you').waitFor()
    await page.getByRole('button', { name: 'Message' }).click()
    await page.waitForURL(/\/messages\/[a-f0-9]{24}$/)
    await page.getByLabel('Message', { exact: true }).fill(`Hello from ${a} ${tag}`)
    await page.getByLabel('Message', { exact: true }).press('Enter')
    await page.locator('span', { hasText: `Hello from ${a} ${tag}` }).waitFor() // not the box it was written in

    const other = await secondPerson(screen, `${b}@example.com`)
    try {
      await other.page.goto('/messages')
      await other.page.getByRole('list', { name: 'Chats' }).getByRole('link', { name: new RegExp(`Test Founder ${a.at(-1)}`) }).click()
      await other.page.getByText(`Hello from ${a} ${tag}`).waitFor()
      // Live: a's next message appears on b's screen without reloading, and b's reply on a's.
      await page.getByLabel('Message', { exact: true }).fill(`Live ping ${tag}`)
      await page.getByRole('button', { name: 'Send' }).click()
      await other.page.getByText(`Live ping ${tag}`).waitFor()
      await other.page.getByLabel('Message', { exact: true }).fill(`Reply from ${b} ${tag}`)
      await other.page.getByRole('button', { name: 'Send' }).click()
      await page.getByText(`Reply from ${b} ${tag}`).waitFor()
      // b deletes their message; a sees it go, live.
      await other.page.getByRole('button', { name: new RegExp(`Reply from ${b} ${tag}`) }).click()
      await other.page.getByRole('button', { name: 'Delete message' }).click()
      await page.getByText('Message deleted').waitFor()
      assert.equal(await page.getByText(`Reply from ${b} ${tag}`).count(), 0)
      assert.deepEqual(other.errors, [], 'no errors in the second browser')
    } finally {
      await other.close()
    }
    // a reports one of b's messages.
    await apiCall(bToken, (await apiCall(bToken, '/chats')).chats.map((c) => `/chats/${c.id}/messages`)[0], { body: `Rude ${tag}` })
    await page.getByText(`Rude ${tag}`).waitFor()
    await page.getByRole('button', { name: new RegExp(`Rude ${tag}`) }).click()
    await page.getByRole('button', { name: 'Report message' }).click()
    const adminToken = await apiLogin(ADMIN)
    let found = false
    for (let i = 0; i < 20 && !found; i++) {
      found = (await apiCall(adminToken, '/admin/queue')).messages.some((m) => m.body === `Rude ${tag}`)
      if (!found) await new Promise((r) => setTimeout(r, 250))
    }
    assert.ok(found, 'reported message reaches the admin queue')
  }))

  test(`${screen}: create a group, rename, add, remove, leave; block from a profile`, () => withPage(screen, async (page) => {
    const [a, c, d, blocked] = screen === 'phone' ? ['builder0', 'builder8', 'builder3', 'builder5'] : ['builder1', 'builder4', 'builder6', 'builder7']
    const nameOf = (u) => `Test Builder ${u.at(-1)}`
    await mutualFollow(a, c)
    await mutualFollow(a, d)
    page.on('dialog', (x) => x.accept())
    await uiLogin(page, `${a}@example.com`)
    await page.getByRole('link', { name: 'Messages' }).first().click()
    await page.getByRole('link', { name: 'New group' }).click()
    await page.getByLabel('Group name').fill(`Team ${tag}`)
    await page.getByText(nameOf(c), { exact: true }).click()
    await page.getByRole('button', { name: 'Create group' }).click()
    await page.getByText(/created the group/).waitFor()
    await page.getByLabel('Message', { exact: true }).fill(`First group message ${tag}`)
    await page.getByRole('button', { name: 'Send' }).click()
    await page.getByRole('button', { name: `First group message ${tag}` }).waitFor() // the bubble: the box still holds the words for a moment

    await page.getByRole('button', { name: 'Group info' }).click()
    await page.getByLabel('Group name').fill(`Renamed ${tag}`)
    await page.getByRole('button', { name: 'Rename' }).click()
    await page.getByRole('button', { name: 'Add people' }).click()
    await page.getByText(nameOf(d), { exact: true }).click()
    await page.getByRole('button', { name: 'Add 1 to the group' }).click()
    await page.getByRole('list', { name: 'Members' }).getByText(nameOf(d)).waitFor()
    await page.getByRole('button', { name: `Remove ${nameOf(c)}` }).click()
    await page.getByRole('button', { name: `Remove ${nameOf(c)}` }).waitFor({ state: 'detached' })
    await page.getByRole('button', { name: 'Back to chat' }).click()
    await page.getByRole('heading', { name: `Renamed ${tag}` }).waitFor()
    await page.getByText(new RegExp(`removed ${nameOf(c)}`)).waitFor()

    // d now owns nothing; a leaves and d becomes the owner.
    await page.getByRole('button', { name: 'Group info' }).click()
    await page.getByRole('button', { name: 'Leave group' }).click()
    await page.waitForURL(/\/messages$/)
    const dChats = await apiCall(await apiLogin(`${d}@example.com`), '/chats')
    assert.equal(dChats.chats.find((x) => x.name === `Renamed ${tag}`)?.isOwner, true, 'ownership handed on')

    await page.goto(`/u/${blocked}`)
    await page.getByRole('button', { name: `More options for ${nameOf(blocked)}` }).click()
    await page.getByRole('menuitem', { name: 'Block' }).click()
    await page.getByRole('button', { name: 'Unblock' }).click()
    await page.getByRole('button', { name: 'Follow', exact: true }).waitFor()
  }))
  test(`${screen}: HQ: set up, invite by link, assign, hand in with links, ship, Ship Log and report`, () => withPage(screen, async (page) => {
    page.on('dialog', (d) => d.accept())
    await signup(page, { email: `hq${tag}@example.com`, role: 'founder' })
    await page.goto('/hq')
    await page.getByRole('link', { name: 'Set up HQ' }).click()
    await page.getByLabel('Startup name').fill(`HQ ${tag}`)
    await page.getByRole('button', { name: 'Set up HQ' }).click()
    await page.waitForURL(/\/hq\/[a-f0-9]{24}\/team\?new=1/)
    const hqId = page.url().match(/\/hq\/([a-f0-9]{24})/)[1]
    await page.getByText('Your HQ is ready').waitFor()
    await page.getByRole('button', { name: 'Make an invite link' }).click()
    const link = await page.locator('code').filter({ hasText: '/hq/join/' }).textContent()
    await fits(page)

    const builder = screen === 'phone' ? 'builder8' : 'builder9'
    const b = await secondPerson(screen, `${builder}@example.com`)
    await b.page.goto(new URL(link).pathname)
    await b.page.getByRole('button', { name: 'Join the team' }).click()
    await b.page.waitForURL(new RegExp(`/hq/${hqId}$`))

    const title = `Landing page ${tag}`
    await page.goto(`/hq/${hqId}/items`)
    await page.getByRole('button', { name: 'New item' }).click()
    await page.getByLabel('What needs doing?').fill(title)
    await page.getByRole('button', { name: `Test Builder ${builder.slice(-1)}` }).click()
    await page.getByRole('button', { name: 'Add item' }).click()
    await page.getByRole('link', { name: new RegExp(title) }).waitFor()

    await b.page.goto(`/hq/${hqId}/items`)
    await b.page.getByRole('link', { name: new RegExp(title) }).click()
    await b.page.getByLabel('What did you do?').fill('Built it. **Mobile** checked.')
    for (const [url, label] of [['https://github.com/vercel/next.js', 'GitHub'], ['https://www.figma.com/design/abc123/Landing', 'Figma']]) {
      await b.page.getByLabel('Paste a link').fill(url)
      await b.page.getByRole('button', { name: 'Add link' }).click()
      await b.page.getByRole('list', { name: 'Attached' }).getByText(label, { exact: true }).waitFor()
    }
    await fits(b.page)
    await b.page.getByRole('button', { name: 'Hand in for review' }).click()
    await b.page.getByText('In review', { exact: true }).waitFor()
    assert.deepEqual(b.errors, [], 'no errors in the builder console')
    await b.close()

    await page.goto(`/hq/${hqId}`)
    await page.getByRole('heading', { name: 'Waiting for your review' }).waitFor()
    await page.getByRole('link', { name: new RegExp(title) }).click()
    await page.getByText('Built it.').waitFor()
    await page.getByRole('button', { name: 'Ship it' }).click()
    await page.getByText("Shipped. It's in the Ship Log").waitFor()
    await page.goto(`/hq/${hqId}/shipped`)
    await page.getByRole('list', { name: 'Ship Log' }).getByText(title).waitFor()
    await page.goto(`/hq/${hqId}/reports`)
    await page.getByRole('button', { name: 'Make a report' }).click()
    await page.getByRole('heading', { name: 'Build Week 1' }).waitFor()
    await page.locator('article').getByText(title).waitFor()
    await fits(page)
  }))
}
