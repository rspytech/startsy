// Browser tests for startsy.in (R1). Starts its own throwaway server (web-backend test server, port 5320) and the
// site's dev server (port 4173), then runs every flow on a 360px phone and a 1280px desktop.
//   node --test --test-concurrency=1 tests/e2e.mjs
// (Playwright's own runner hangs on this PC, so this drives Chromium directly.)
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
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
  await start(process.execPath, ['scripts/test-server.mjs'], { cwd: path.join(root, 'web-backend'), env: { ...process.env, PORT: String(API_PORT), GAME_MIN_MS: '0' } }, /Test server ready/)
  await start('npx', ['vite', '--port', '4173', '--strictPort'], { cwd: process.cwd(), env: { ...process.env, VITE_API_URL: `http://localhost:${API_PORT}` } }, /ready in|Local:/)
  browser = await chromium.launch()
})
after(async () => {
  await browser?.close()
  for (const p of procs) { try { process.platform === 'win32' ? spawn('taskkill', ['/pid', String(p.pid), '/T', '/F']) : p.kill() } catch { /* gone */ } }
})

async function withPage(screen, fn) {
  const ctx = await browser.newContext({ ...screens[screen], baseURL: WEB })
  const page = await ctx.newPage()
  page.setDefaultTimeout(20_000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|status of 4\d\d/.test(m.text()) && errors.push(m.text()))
  try {
    await fn(page)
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

async function signup(page, { email, roles, play }) { // play: "Play startsy world" was pressed, so the page is there already
  if (!play) await page.goto(`/signup${roles.length === 1 ? `?role=${roles[0]}` : ''}`)
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Send code' }).click()
  await page.getByLabel('6-digit code').waitFor()
  await page.getByLabel('6-digit code').fill(await code(email))
  await page.getByRole('button', { name: 'Confirm email' }).click()
  await page.getByLabel('Password').fill('Sign1upPass')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.getByRole('heading', { name: play ? 'How do you want to play?' : 'What brings you here?' }).waitFor()
  for (const r of ['founder', 'builder']) {
    const btn = page.getByRole('button', { name: new RegExp(`^${r}`, 'i') })
    if ((await btn.getAttribute('aria-pressed')) === 'true' !== roles.includes(r)) await btn.click()
  }
  await page.getByRole('button', { name: 'Continue' }).click()
  const username = email.split('@')[0].replace(/[^a-z0-9]/g, '').slice(0, 20)
  await page.getByLabel('Full name').fill('E2E Person')
  await page.getByLabel('Username').fill(username)
  await page.getByText('Available.').waitFor()
  await page.getByLabel('College or city').fill('VJTI Mumbai')
  if (play) return page.getByRole('button', { name: 'Next, my player' }).click()
  if (roles.includes('founder')) {
    await page.getByLabel('Startup name').fill('Hostel Hub')
    await page.getByLabel('One line on what it does').fill('Rooms near campus')
    await page.getByRole('radio', { name: 'Prototype' }).click()
  }
  if (roles.includes('builder')) {
    await page.getByLabel('Skills').fill('React, Figma')
    await page.getByLabel('Hours a week you can give').fill('8')
  }
  await page.getByRole('button', { name: 'Finish and enter startsy' }).click()
  await page.waitForURL(/\/home/)
  await page.getByRole('heading', { name: /Welcome, E2E/ }).waitFor()
  return username
}

// startsy world: plays all the moments of a job, taking the first choices.
async function playMoments(page) {
  const box = page.getByRole('group', { name: /^Choose/ })
  const on = page.getByRole('button', { name: /^(Next|Done)$/ })
  for (;;) {
    await on.or(box).or(page.getByRole('link', { name: /^Back to/ })).first().waitFor()
    if (await on.count()) { await on.click(); continue }
    if (!(await box.count())) return
    const label = await box.getAttribute('aria-label')
    for (let i = 0; i < (Number(label.match(/\d/)?.[0]) || 1); i++) await box.getByRole('button').nth(i).click()
    await Promise.all([page.waitForResponse((r) => /\/moment"/.test(r.request().postData() || '')), page.getByRole('button', { name: 'Do it' }).click()])
    await page.getByRole('button', { name: /^(Do it|One moment)$/ }).waitFor({ state: 'detached' })
  }
}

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

  for (const roles of [['founder'], ['builder'], ['founder', 'builder']]) {
    test(`${screen}: sign up as ${roles.join(' + ')}`, () => withPage(screen, async (page) => {
      const username = await signup(page, { email: `e2e${roles.join('')}${tag}@example.com`, roles })
      await page.goto(`/u/${username}`)
      await page.getByRole('heading', { name: 'E2E Person' }).waitFor()
      if (roles.includes('founder')) await page.getByText('Hostel Hub').waitFor()
      if (roles.includes('builder')) await page.getByText('Can help with').waitFor()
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
    await page.getByRole('heading', { name: 'Admin' }).waitFor()
    await page.getByText('Members').waitFor()
    await page.getByRole('link', { name: 'Moderation' }).click()
    const item = page.locator('li', { hasText: `Mod target ${tag}` })
    await item.getByRole('button', { name: 'Remove' }).click()
    await item.waitFor({ state: 'detached' })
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
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'no sideways scroll')
  }))

  test(`${screen}: startsy world from the entry page: account, player, tour, a first startup and its first work`, () => withPage(screen, async (page) => {
    await page.goto('/')
    const scene = page.locator('[data-dot="world"]')
    await scene.getByRole('heading', { name: 'Open a startup in a living copy of India' }).waitFor()
    await scene.getByRole('link', { name: 'Play startsy world' }).click()
    await page.waitForURL(WEB + '/signup?play=1')
    await signup(page, { email: `e2eplay${tag}@example.com`, roles: ['founder'], play: true })
    await page.getByRole('heading', { name: 'Make your player' }).waitFor()
    await page.getByText('Glasses', { exact: true }).click()
    await page.getByRole('button', { name: 'Enter Mumbai' }).click() // from "VJTI Mumbai"
    for (let i = 1; i <= 6; i++) await page.getByRole('dialog', { name: `Tour, step ${i} of 6` }).getByRole('button').last().click()
    await page.waitForURL(WEB + '/world/new')
    await page.getByRole('button', { name: 'Food and kitchens' }).click()
    await page.getByRole('button', { name: /^Hostel tiffin/ }).click()
    await page.getByText(/^\d+ of 10 would use it$/).waitFor()
    await page.getByRole('button', { name: 'Go with this' }).click()
    await page.getByLabel('Name').fill(`Dabba ${tag}`)
    await page.getByRole('button', { name: /^Open in / }).click()
    await page.getByRole('heading', { name: `Dabba ${tag}` }).waitFor()
    await page.getByRole('button', { name: 'Build a first version' }).click()
    await page.getByRole('dialog').getByRole('button', { name: /^Start for ₹/ }).click()
    await page.waitForURL(/\/world\/j\//)
    await playMoments(page)
    await page.getByText('You did your part. The rest takes time.').waitFor()
    await page.goto('/home') // the world sits on top of the Community, and has no tour the second time
    await page.getByRole('heading', { name: `Dabba ${tag}` }).waitFor()
    await page.getByRole('link', { name: 'Open the world' }).click()
    await page.getByRole('button', { name: 'See how it goes' }).or(page.getByRole('link', { name: 'See how it goes' })).waitFor()
    assert.equal(await page.getByRole('dialog').count(), 0, 'the tour comes once')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'no sideways scroll')
  }))

  test(`${screen}: startsy world together: a seat, a player made on the way, the team chat, work given and paid`, () => withPage(screen, async (page) => {
    const [boss, hand, name] = screen === 'phone' ? ['founder5', 'builder6', 'Test Builder 6'] : ['founder9', 'builder8', 'Test Builder 8']
    const token = await apiLogin(`${boss}@example.com`)
    await apiCall(token, '/world/player', { home: 12, path: 'found', look: '' })
    const read = await apiCall(token, '/world/ideas/read', { name: 'Hostel tiffin', place: 12, twist: '' })
    const { id } = await apiCall(token, '/world/startups', { readingId: read.readingId, name: `Team ${tag}` })
    await uiLogin(page, `${boss}@example.com`)
    await page.goto(`/world/s/${id}?tab=team`)
    await page.getByLabel('Find builders').fill(name)
    await page.getByRole('button', { name: `Offer ${name} a seat` }).click()
    await page.getByLabel(/^What will they do at/).fill('Kitchen lead')
    await page.getByRole('button', { name: 'Send the offer' }).click()
    await page.getByRole('dialog').waitFor({ state: 'detached' })

    const other = await secondPerson(screen, `${hand}@example.com`)
    await other.page.goto('/notifications')
    await other.page.getByRole('link', { name: /offers you a seat/ }).first().click()
    await other.page.getByRole('button', { name: 'Accept' }).click()
    await other.page.getByRole('heading', { name: 'Make your player' }).waitFor() // has never played
    await other.page.getByRole('button', { name: 'Done, go back' }).click()
    await other.page.getByRole('button', { name: 'Accept' }).click()
    await other.page.waitForURL(new RegExp(`/world/s/${id}`))
    await other.page.getByRole('link', { name: 'Chat' }).click()
    await other.page.getByLabel('Message', { exact: true }).fill('Where do we start?')
    await other.page.getByRole('button', { name: 'Send' }).click()
    await page.getByRole('link', { name: 'Chat' }).click() // appears by itself with the first seat
    await page.getByText('Where do we start?').waitFor()

    await page.goto(`/world/s/${id}?tab=team`)
    await page.getByRole('button', { name: 'Give work' }).click()
    await page.getByRole('dialog').getByRole('button', { name: /^Build it better/ }).click()
    await page.getByRole('dialog').getByRole('button', { name: /^Start for ₹/ }).click()
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    await other.page.getByRole('link', { name: 'Open the job' }).click()
    await playMoments(other.page)
    await fetch(`http://localhost:${API_PORT + 1}/world-days?n=15`)
    await other.page.reload()
    await other.page.getByText('Done by').waitFor()
    await page.goto(`/world/s/${id}?tab=money`)
    await page.getByText(/^Test Builder \d: Build it better$/).waitFor()
    assert.deepEqual(other.errors, [], "no errors in the builder's console")
    await other.close()
  }))

  test(`${screen}: the owner's control room of startsy world: try a change, apply it, take it back, find a person`, () => withPage(screen, async (page) => {
    await uiLogin(page, ADMIN)
    await page.goto('/admin/world?part=necessities')
    await page.getByRole('group', { name: 'Petrol pump: does it run?' }).getByRole('button', { name: 'Badly' }).click()
    await page.getByRole('button', { name: 'Try it first' }).click()
    const sheet = page.getByRole('dialog', { name: 'Try it first' })
    await sheet.getByRole('button', { name: 'Apply' }).click({ timeout: 60_000 }) // enabled once 30 days were lived twice
    await page.getByText(/^Done: /).waitFor()
    await page.getByRole('button', { name: 'Log', exact: true }).click()
    await page.getByRole('button', { name: 'Undo' }).first().click()
    await page.getByText('Taken back').first().waitFor()
    await page.getByRole('button', { name: 'People', exact: true }).click()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'no sideways scroll')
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
      const money = await place.getByText(/^₹[\d,]+$/).first().innerText()
      await place.getByRole('button', { name: new RegExp(`^${wants.match(/^Wants (\w+)/)[1]}`) }).click()
      if ((await place.getByText(/^₹[\d,]+$/).first().innerText()) !== money) served++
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
    await page.getByText(`Hello from ${a} ${tag}`).waitFor()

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
    await page.getByText(`First group message ${tag}`).waitFor()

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
    const noSideScroll = async (p) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no sideways scroll on ${p.url()}`)
    await signup(page, { email: `hq${tag}@example.com`, roles: ['founder'] })
    await page.goto('/hq')
    await page.getByRole('link', { name: 'Set up HQ' }).click()
    await page.getByLabel('Startup name').fill(`HQ ${tag}`)
    await page.getByRole('button', { name: 'Set up HQ' }).click()
    await page.waitForURL(/\/hq\/[a-f0-9]{24}\/team\?new=1/)
    const hqId = page.url().match(/\/hq\/([a-f0-9]{24})/)[1]
    await page.getByText('Your HQ is ready').waitFor()
    await page.getByRole('button', { name: 'Make an invite link' }).click()
    const link = await page.locator('code').filter({ hasText: '/hq/join/' }).textContent()
    await noSideScroll(page)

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
    await noSideScroll(b.page)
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
    await noSideScroll(page)
  }))
}
