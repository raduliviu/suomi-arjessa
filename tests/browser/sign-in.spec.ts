import type { Page } from '@playwright/test'
import { expect, noVoices, tap, test } from './fixtures.ts'

const email = (page: Page) => page.getByLabel('Your email')
const code = (page: Page) => page.getByLabel('Your code')
const askFor = async (page: Page, address: string) => {
  await email(page).fill(address)
  await tap(page, 'Email me a code')
}
const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })

test('email, then code, then back to where you were', async ({ guest: page, site }) => {
  await page.goto('/sign-in?returnTo=/words')
  await expect(page.getByText('New here? This creates your account.')).toBeVisible()
  await askFor(page, 'Ann@Example.com')
  await expect(heading(page, 'Check your email')).toBeVisible()
  await expect(page.getByText('We sent a code to Ann@Example.com. It works for 5 minutes.')).toBeVisible()
  await expect(code(page)).toBeFocused()
  await expect(code(page)).toHaveAttribute('autocomplete', 'one-time-code')
  // Pasted as an email program might show it.
  const digits = await site.code('ann@example.com')
  await code(page).fill(`${digits.slice(0, 3)} ${digits.slice(3)}`)
  await tap(page, 'Sign in')
  await expect(heading(page, 'Words')).toBeVisible()
})

test('a wrong code says so, and the third time asks for a new one', async ({ guest: page, site }) => {
  await page.goto('/sign-in')
  await askFor(page, 'ann@example.com')
  const wrong = (await site.code('ann@example.com')) === '000000' ? '111111' : '000000'
  for (let k = 0; k < 3; k++) {
    await code(page).fill(wrong)
    await tap(page, 'Sign in')
    await expect(page.getByRole('alert')).toHaveText(
      "That code isn't right. Check the newest email, or ask for a new code.",
    )
    await expect(code(page)).toHaveAccessibleDescription(/isn't right/)
  }
  await tap(page, 'Sign in')
  await expect(page.getByRole('alert')).toHaveText('Too many tries with that code. Ask for a new one.')
})

test('every other problem says what to do', async ({ guest: page }) => {
  const says = (text: string) => expect(page.getByRole('alert')).toHaveText(text)
  const answer = (status: number, body: object = {}) =>
    page.route('**/api/auth/**', (r) => r.fulfill({ status, json: body }), { times: 1 })
  await page.goto('/sign-in')
  await askFor(page, 'not-an-address')
  await says("That doesn't look like an email address.")
  await answer(502, { code: 'EMAIL_NOT_SENT' })
  await askFor(page, 'ann@example.com')
  await says("The email couldn't be sent. Try again.")
  await answer(429, { code: 'CODE_TOO_SOON', retryAfter: 40 })
  await tap(page, 'Email me a code')
  await says('You can ask for a new code in 40 seconds.')
  await answer(429, { code: 'CODE_TOO_MANY', retryAfter: 1500 })
  await tap(page, 'Email me a code')
  await says("That's a lot of codes. Try again in 25 minutes.")
  await answer(429)
  await tap(page, 'Email me a code')
  await says("That's a lot of tries. Wait a minute, then try again.")
  await page.context().setOffline(true)
  await tap(page, 'Email me a code')
  await says("Can't reach the server. Check your connection.")
  await page.context().setOffline(false)
  await tap(page, 'Email me a code')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await answer(400, { code: 'OTP_EXPIRED' })
  await code(page).fill('123456')
  await tap(page, 'Sign in')
  await says('That code has expired. Ask for a new one.')
})

test('a new code can be asked for after a wait, and the email can be changed', async ({ guest: page, site }) => {
  await page.clock.install()
  await page.goto('/sign-in')
  await askFor(page, 'ann@example.com')
  const again = page.getByRole('button', { name: /^Send a new code/ })
  await expect(again).toBeDisabled()
  await expect(again).toHaveText(/^Send a new code in \d+ s$/)
  await page.clock.runFor(61_000)
  await expect(again).toHaveText('Send a new code')
  site.forgetLimits()
  await again.click()
  await expect(page.getByText('A new code is on its way.')).toBeVisible()
  await expect(again).toBeDisabled()
  await tap(page, 'Use another email')
  await expect(email(page)).toHaveValue('ann@example.com')
})

test('answers waiting from one person are not saved to the next', async ({ learner: page, site }) => {
  await page.goto('/chapters/cafe/mission')
  await expect(page.getByRole('button', { name: 'I did it' })).toBeVisible()
  await page.context().clearCookies()
  await tap(page, 'I did it')
  await expect(page.getByText("You've been signed out.")).toBeVisible()
  await site.signIn(page, 'ben@example.com')
  await expect(page.getByRole('button', { name: 'I did it' })).toBeVisible()
  await expect(page.getByText('Not saved yet')).toHaveCount(0)
  expect((await (await page.request.get('/api/state')).json()).steps).toEqual({})
})

test("another tab signed in as someone else never gets this tab's answers", async ({ learner: page, site }) => {
  await page.goto('/chapters/cafe/mission')
  await expect(page.getByRole('button', { name: 'I did it' })).toBeVisible()
  const other = await page.context().newPage()
  await other.addInitScript(noVoices)
  await page.context().clearCookies()
  await other.goto('/sign-in')
  await site.signIn(other, 'ben@example.com')
  await expect(heading(other, 'Today')).toBeVisible()
  await tap(page, 'I did it')
  await expect(page.getByText("You've been signed out.")).toBeVisible()
  expect((await (await page.request.get('/api/state')).json()).steps).toEqual({})
  // Signing in again as the first person still saves it.
  await site.signIn(page)
  await expect
    .poll(async () => (await (await page.request.get('/api/state')).json()).steps.cafe?.mission?.done)
    .toBe(true)
})
