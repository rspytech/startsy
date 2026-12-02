// Browser tests: sign up → verify email → profile → post → log out → log in, wrong password, admin login.
// Runs each on a phone and a desktop screen. Needs the throwaway test server (TEST_API_URL, default :5180) and the
// web app dev server on :4173 (see docs/phase2/RUN_LOCALLY_WEB.md).   node --test tests/e2e.mjs
// (Playwright's own test runner hangs on this PC while loading files, so this drives the browser directly.)
import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium, devices } from '@playwright/test'

const WEB = process.env.TEST_WEB_URL || 'http://localhost:4173'
const API = process.env.TEST_API_URL || 'http://localhost:5180'
const OTP = API.replace(/:(\d+)$/, (_, p) => `:${Number(p) + 1}`) // test server's side door, port + 1
const screens = { phone: devices['Pixel 7'], desktop: { viewport: { width: 1280, height: 800 } } }

const browser = await chromium.launch()
after(() => browser.close())

async function withPage(screen, fn) {
  const ctx = await browser.newContext({ ...screens[screen], baseURL: WEB })
  const page = await ctx.newPage()
  page.setDefaultTimeout(20_000)
  try { await fn(page) } finally { await ctx.close() }
}

for (const screen of Object.keys(screens)) {
  test(`${screen}: new member signs up, posts, logs out and back in`, () => withPage(screen, async (page) => {
    const name = `e2e${screen}${Date.now() % 100000}`
    const email = `${name}@example.invalid`
    const password = 'E2etest@123'

    await page.goto('/app/signup')
    await page.getByRole('button', { name: /Community member/ }).click()
    await page.getByLabel('Username').fill(name)
    await page.getByLabel('Password', { exact: true }).fill(password)
    await page.getByLabel('Confirm password').fill(password)
    await page.getByRole('button', { name: 'Create account' }).click()
    await page.waitForURL(/\/app\/onboarding/)

    await page.getByLabel('Email').fill(email)
    await page.getByRole('button', { name: 'Send code' }).click()
    await page.getByLabel('Code').waitFor()
    const { otp } = await (await fetch(`${OTP}/otp?email=${encodeURIComponent(email)}`)).json()
    assert.ok(otp, 'test server returned a code')
    await page.getByLabel('Code').fill(String(otp))
    await page.getByRole('button', { name: 'Verify' }).click()

    await page.getByLabel('Full name').fill('E2E Tester')
    await page.getByLabel('Age').fill('21')
    await page.getByLabel('Gender').selectOption('Other')
    await page.getByLabel('Phone').fill(`98${Date.now() % 100000000}`)
    await page.getByRole('button', { name: 'Finish' }).click()
    await page.waitForURL(/\/app\/?$/)

    await page.goto('/app/create')
    const text = `Hello from ${name}`
    await page.getByPlaceholder('What are you working on?').fill(text)
    await page.getByRole('button', { name: 'Post', exact: true }).click()
    await page.getByText(text).waitFor()

    await page.goto('/app/settings')
    await page.getByRole('button', { name: 'Log out' }).click()
    await page.waitForURL(/\/app\/login/)
    await page.getByLabel('Username or email').fill(name)
    await page.getByLabel('Password').fill(password)
    await page.getByRole('button', { name: 'Log in' }).click()
    await page.waitForURL(/\/app\/settings/) // returns to where you were
    await page.goto('/app')
    await page.getByText(text).waitFor()
  }))

  test(`${screen}: wrong password shows the server message`, () => withPage(screen, async (page) => {
    await page.goto('/app/login')
    await page.getByLabel('Username or email').fill('testfounder')
    await page.getByLabel('Password').fill('Wrong@1234')
    await page.getByRole('button', { name: 'Log in' }).click()
    assert.match(await page.getByRole('alert').textContent(), /invalid/i)
  }))

  test(`${screen}: admin opens the admin panel from Settings; others see no button`, () => withPage(screen, async (page) => {
    await page.goto('/app/login')
    await page.getByLabel('Username or email').fill('testadmin')
    await page.getByLabel('Password').fill('Test@12345')
    await page.getByRole('button', { name: 'Log in' }).click()
    await page.waitForURL(/\/app\/?$/)
    await page.goto('/app/settings')
    await page.getByRole('button', { name: 'Open admin panel' }).click()
    await page.waitForURL(/\/admin\//)

    await page.goto('/app/login')
    await page.evaluate(() => localStorage.clear())
    await page.goto('/app/login')
    await page.getByLabel('Username or email').fill('testmember')
    await page.getByLabel('Password').fill('Test@12345')
    await page.getByRole('button', { name: 'Log in' }).click()
    await page.waitForURL(/\/app\/?$/)
    await page.goto('/app/settings')
    await page.getByText('Rate Startsy').waitFor()
    assert.equal(await page.getByRole('button', { name: 'Open admin panel' }).count(), 0)
  }))
}

const loginAs = async (page, who) => {
  await page.goto('/app/login')
  await page.getByLabel('Username or email').fill(who)
  await page.getByLabel('Password').fill('Test@12345')
  await page.getByRole('button', { name: 'Log in' }).click()
  await page.waitForURL(/\/app\/?$/)
}

test('jobs: founder posts, member applies, founder sees the application', async () => {
  const role = `Tester ${Date.now() % 100000}`
  await withPage('desktop', async (page) => {
    await loginAs(page, 'testfounder')
    await page.goto('/app/create')
    await page.getByRole('tab', { name: 'Job' }).click()
    await page.getByLabel('Role').fill(role)
    await page.getByLabel('Description').fill('Test the web app before launch')
    await page.getByRole('button', { name: 'Post', exact: true }).click()
    await page.getByText(role).waitFor()
  })
  await withPage('phone', async (page) => {
    await loginAs(page, 'testmember')
    const card = page.locator('article', { hasText: role })
    await card.getByRole('button', { name: 'Apply' }).click()
    await card.getByLabel('Why you fit').fill('I test every app I use')
    await card.getByRole('button', { name: 'Send application' }).click()
    await card.getByText('Application sent').waitFor()
  })
  await withPage('desktop', async (page) => {
    await loginAs(page, 'testfounder')
    await page.goto('/app/jobs')
    const job = page.locator('li', { hasText: role }).first()
    await job.getByRole('button', { name: 'View applicants' }).click()
    await job.getByText('I test every app I use').waitFor()
  })
})

test('edit profile saves', () => withPage('desktop', async (page) => {
  await loginAs(page, 'testmember')
  await page.goto('/app/profile/edit')
  await page.getByLabel('Tagline').fill('Designer who ships')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.waitForURL(/\/app\/profile$/)
  await page.getByText('Designer who ships').waitFor()
}))
