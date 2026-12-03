// Browser tests for startsy.in (R1). Starts its own throwaway server (web-backend test server, port 5320) and the
// site's dev server (port 4173), then runs every flow on a 360px phone and a 1280px desktop.
//   node --test --test-concurrency=1 tests/e2e.mjs
// (Playwright's own runner hangs on this PC, so this drives Chromium directly.)
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { chromium } from '@playwright/test'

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

async function uiLogin(page, email, password = PW) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()
  await page.waitForURL(/\/home/)
}

async function signup(page, { email, roles }) {
  await page.goto(`/signup${roles.length === 1 ? `?role=${roles[0]}` : ''}`)
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Send code' }).click()
  await page.getByLabel('6-digit code').waitFor()
  await page.getByLabel('6-digit code').fill(await code(email))
  await page.getByRole('button', { name: 'Confirm email' }).click()
  await page.getByLabel('Password').fill('Sign1upPass')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.getByRole('heading', { name: 'What brings you here?' }).waitFor()
  for (const r of ['founder', 'builder']) {
    const btn = page.getByRole('button', { name: new RegExp(r, 'i') })
    if ((await btn.getAttribute('aria-pressed')) === 'true' !== roles.includes(r)) await btn.click()
  }
  await page.getByRole('button', { name: 'Continue' }).click()
  const username = email.split('@')[0].replace(/[^a-z0-9]/g, '').slice(0, 20)
  await page.getByLabel('Full name').fill('E2E Person')
  await page.getByLabel('Username').fill(username)
  await page.getByText('Available.').waitFor()
  await page.getByLabel('College or city').fill('VJTI Mumbai')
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

for (const screen of Object.keys(screens)) {
  const tag = `${screen}${Date.now() % 100000}`

  test(`${screen}: public pages load (landing, blog, article, legal)`, () => withPage(screen, async (page) => {
    await page.goto('/')
    await page.getByRole('heading', { level: 1, name: 'Starting made easy.' }).waitFor()
    await page.getByRole('link', { name: /Join as a Founder/ }).waitFor()
    await page.getByRole('heading', { name: 'From the Community' }).waitFor()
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
    await composer.getByLabel('Topic').selectOption('building')
    await composer.getByRole('button', { name: 'Post', exact: true }).click()
    await page.getByText(`Shipping our beta ${tag}`).waitFor()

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
}
