import type { Page } from '@playwright/test'
import { expect, noVoices, tap, test } from './fixtures.ts'

const link = (page: Page, name: string | RegExp) => page.getByRole('link', { name })
const mission = (page: Page) => link(page, /^Order a real coffee/)
const steps = async (page: Page) =>
  ((await (await page.request.get('/api/state')).json()) as { steps: { cafe?: Record<string, { done: boolean }> } })
    .steps
const doMission = async (page: Page) => {
  await page.goto('/chapters/cafe/mission')
  await tap(page, 'I did it')
}

test('a guest saves progress with email, and finds it in the account', async ({ guest: page, site }) => {
  await doMission(page)
  await page.goto('/today')
  await expect(page.getByText("It's only in this browser for now, and may be cleared.")).toBeVisible()
  await link(page, 'Save with email').click()
  await site.signIn(page, 'ann@example.com')
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
  await expect(page.getByText('Keep your progress')).toHaveCount(0)
  expect((await steps(page)).cafe!.mission!.done).toBe(true)
  await page.goto('/settings')
  await tap(page, 'Sign out')
  await expect(link(page, 'Sign in')).toBeVisible()
  await page.goto('/chapters/cafe')
  await expect(mission(page)).toBeVisible()
  await expect(mission(page)).not.toContainText('Done')
})

test('guest progress joins an account that already has some', async ({ learner: page, site }) => {
  await page.goto('/chapters/cafe/phrases')
  const saved = page.waitForResponse('**/steps/phrases')
  await tap(page, 'Next')
  await saved
  await page.goto('/settings')
  await tap(page, 'Sign out')
  await expect(link(page, 'Sign in')).toBeVisible()
  await doMission(page)
  await page.goto('/sign-in?returnTo=/chapters/cafe')
  await site.signIn(page)
  await expect(mission(page)).toContainText('Done')
  await expect(page.getByText('Continue at 2 of 32')).toBeVisible()
})

test('if combining fails, the page says so and tries again, also after a reload', async ({ guest: page, site }) => {
  await doMission(page)
  await page.route('**/api/progress', (r) => r.fulfill({ status: 503 }))
  await page.goto('/sign-in?returnTo=/chapters/cafe')
  await site.signIn(page)
  const notice = page.getByText("Your progress from this browser isn't in your account yet. I'll keep trying.")
  await expect(notice).toBeVisible()
  await page.reload()
  await expect(notice).toBeVisible()
  await expect(mission(page)).not.toContainText('Done')
  await page.unroute('**/api/progress')
  await expect(mission(page)).toContainText('Done')
  await expect(notice).toHaveCount(0)
})

test('if the server refuses it, the page says it is still here', async ({ guest: page, site }) => {
  await doMission(page)
  await page.route('**/api/progress', (r) => r.fulfill({ status: 400 }))
  await page.goto('/sign-in?returnTo=/chapters/cafe')
  await site.signIn(page)
  await expect(
    page.getByText("Your progress from this browser couldn't be added. It's still saved here."),
  ).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('suomi-guest'))).toContain('mission')
})

test("a guest's work in another tab is not lost when signing in", async ({ guest: page, site }) => {
  await doMission(page)
  const other = await page.context().newPage()
  await other.addInitScript(noVoices)
  await other.goto('/chapters/cafe/phrases')
  await expect(other.getByRole('button', { name: 'Next' })).toBeVisible()
  // Held on the way, while the other tab goes on.
  let release = () => {}
  const held = new Promise<void>((r) => (release = r))
  await page.route('**/api/progress', async (r) => {
    await held
    await r.continue()
  })
  await page.goto('/sign-in?returnTo=/chapters/cafe')
  await page.getByLabel('Your email').fill('ann@example.com')
  await tap(page, 'Email me a code')
  await page.getByLabel('Your code').fill(await site.code('ann@example.com'))
  const sending = page.waitForRequest('**/api/progress')
  await tap(page, 'Sign in')
  await sending
  await tap(other, 'Next')
  release()
  await expect(mission(page)).toContainText('Done')
  await expect(page.getByText('Continue at 2 of 32')).toBeVisible()
  // The other tab notices that someone signed in, and saves to the account from now on.
  await tap(other, 'Next')
  await expect.poll(async () => (await steps(page)).cafe?.phrases).toMatchObject({ position: 2 })
})
