import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { expect, OWNER, tap, test, toSettings } from './fixtures.ts'

const signInLink = (page: Page) => page.getByRole('link', { name: 'Sign in' })
const doMission = async (page: Page) => {
  await page.goto('/chapters/cafe/mission')
  await tap(page, 'I did it')
  await expect(page.getByRole('button', { name: /^Done!/ })).toBeVisible()
}
test('Settings shows your email and downloads your data', async ({ learner: page }) => {
  await doMission(page)
  await expect
    .poll(async () => (await (await page.request.get('/api/state')).json()).steps.cafe?.mission?.done)
    .toBe(true)
  await page.goto('/settings')
  await expect(page.getByText(OWNER)).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download my data' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('suomi-arjessa.json')
  expect(JSON.parse(readFileSync(await file.path(), 'utf8'))).toMatchObject({
    email: OWNER,
    steps: { cafe: { mission: { done: true } } },
  })
})

test('deleting asks for a code, then once more, then leads to Welcome', async ({ learner: page, site }) => {
  await doMission(page)
  await page.goto('/settings')
  await tap(page, 'Delete my account')
  await expect(page.getByText(`we'll email a code to ${OWNER}`)).toBeVisible()
  site.forgetLimits()
  const old = await site.code(OWNER)
  await tap(page, 'Email me a code')
  const box = page.getByLabel('Your code')
  await expect(box).toBeFocused()
  await expect.poll(() => site.code(OWNER)).not.toBe(old)
  const code = await site.code(OWNER)
  const question = page.getByRole('dialog')
  await box.fill(code === '000000' ? '111111' : '000000')
  await tap(page, 'Continue')
  await expect(question).toContainText("This can't be undone.")
  await question.getByRole('button', { name: 'Delete it' }).click()
  await expect(page.getByRole('alert')).toContainText("That code isn't right.")
  await box.fill(code)
  await tap(page, 'Continue')
  await question.getByRole('button', { name: 'Keep it' }).click()
  await expect(question).toBeHidden()
  await tap(page, 'Continue')
  await question.getByRole('button', { name: 'Delete it' }).click()
  await expect(page.getByRole('link', { name: 'Start with Hello!' })).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/')
  expect((await page.request.get('/api/state')).status()).toBe(401)
  expect(await page.evaluate(() => localStorage.getItem('suomi-guest'))).toBeNull()
})

test('the code for deleting still works after closing and opening again', async ({ learner: page, site }) => {
  site.forgetLimits()
  await page.goto('/settings')
  await tap(page, 'Delete my account')
  await tap(page, 'Email me a code')
  await expect(page.getByLabel('Your code')).toBeVisible()
  const code = await site.code(OWNER)
  await tap(page, 'Cancel')
  await tap(page, 'Delete my account')
  await tap(page, 'Email me a code')
  await page.getByLabel('Your code').fill(code)
  await tap(page, 'Continue')
  await page.getByRole('dialog').getByRole('button', { name: 'Delete it' }).click()
  await expect(page.getByRole('link', { name: 'Start with Hello!' })).toBeVisible()
})

test('sign out everywhere ends other devices, and saves first', async ({ learner: page, browser, site }) => {
  const elsewhere = await browser.newContext({ baseURL: site.url })
  const phone = await elsewhere.newPage()
  await phone.goto('/sign-in')
  await site.signIn(phone)
  await expect(phone.getByRole('heading', { name: 'Today' })).toBeVisible()

  await page.route('**/api/chapters/**', (r) => r.abort())
  await doMission(page)
  await toSettings(page)
  await tap(page, 'Sign out everywhere')
  await expect(page.getByRole('dialog')).toContainText("aren't saved yet")
  await tap(page, 'Stay signed in')
  await page.unroute('**/api/chapters/**')
  await tap(page, 'Sign out everywhere')
  await expect(signInLink(page)).toBeVisible()
  expect((await phone.request.get('/api/state')).status()).toBe(401)
  await page.goto('/sign-in?returnTo=/path')
  await site.signIn(page)
  await expect(page.getByRole('link', { name: /At the café/ })).toContainText('1 of 6')
  await elsewhere.close()
})

test('sign out everywhere, when already signed out here, asks to sign in again', async ({ learner: page, site }) => {
  await page.goto('/settings')
  await expect(page.getByText(OWNER)).toBeVisible()
  await page.context().clearCookies()
  await tap(page, 'Sign out everywhere')
  await expect(
    page.getByText('You were already signed out here. Sign in again, then sign out everywhere from Settings.'),
  ).toBeVisible()
  await expect(page.getByText("You've been signed out.")).toHaveCount(0)
  await site.signIn(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
  await tap(page, 'Sign out everywhere')
  await expect(signInLink(page)).toBeVisible()
})
