import type { Page } from '@playwright/test'
import { answer, expect, tap, test } from './fixtures.ts'

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })
const link = (page: Page, name: string | RegExp) => page.getByRole('link', { name })
const at = '2026-12-01T10:00:00.000Z'
const card = {
  due: at,
  last_review: at,
  stability: 1,
  difficulty: 5,
  elapsed_days: 0,
  scheduled_days: 0,
  learning_steps: 0,
  reps: 1,
  lapses: 0,
  state: 1,
}
const later = { ...card, due: '2099-01-01T10:00:00.000Z' }
async function visitedBefore(page: Page, cards: object) {
  await page.addInitScript(
    (s) => {
      if (!localStorage.getItem('visited')) localStorage.setItem('suomi-guest', s)
      localStorage.setItem('visited', '1')
    },
    JSON.stringify({ version: 1, cards, steps: {} }),
  )
}
/** Gets to Settings without reloading, so unsaved changes stay in memory. */
async function toSettings(page: Page) {
  await link(page, 'Close and go back to At the café').click()
  await link(page, 'Today').click()
  await page.getByRole('main').getByRole('link', { name: 'Settings' }).click()
  await expect(heading(page, 'Settings')).toBeVisible()
}

test('Words is empty at first', async ({ guest: page }) => {
  await page.goto('/words')
  await expect(page.getByText('Words you practise will show up here.')).toBeVisible()
  await expect(link(page, 'Review')).toHaveCount(0)
  await page.getByRole('main').getByRole('link', { name: 'Go to Today' }).click()
  await expect(heading(page, 'Today')).toBeVisible()
})

test('Words lists practised words by chapter', async ({ guest: page }) => {
  await visitedBefore(page, { paljonko: later, kahvi: later, ghost: card })
  await page.goto('/words')
  await expect(page.getByRole('heading', { name: 'At the café' })).toBeVisible()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(2)
  const how = page.getByRole('listitem').filter({ hasText: 'Paljonko se maksaa?' })
  await expect(how).toContainText('How much is it?')
  await expect(how).toContainText('Everyday: Paljonks se maksaa?')
  await expect(link(page, 'Review')).toHaveCount(0)
})

test('the review card shows the count and time, and review clears a word', async ({ guest: page }) => {
  await visitedBefore(page, { kahvi: card })
  await page.goto('/words')
  await expect(page.getByText('1 to review')).toBeVisible()
  await expect(page.getByText('About 1 minute', { exact: true })).toBeVisible()
  await link(page, 'Review').click()
  await answer(page, 'kahvi')
  await tap(page, 'Next')
  await expect(page.getByText('All caught up. Hyvää työtä!')).toBeVisible()
  await page.getByRole('link', { name: 'Back to Words', exact: true }).click()
  await expect(page.getByText('kahvi', { exact: true })).toBeVisible()
  await expect(page.getByText('1 to review')).toHaveCount(0)
})

test('a guest can clear progress, after a question', async ({ guest: page }) => {
  await visitedBefore(page, { kahvi: later })
  await page.goto('/settings')
  const clear = page.getByRole('button', { name: 'Clear progress on this device' })
  await clear.click()
  const question = page.getByRole('dialog')
  await expect(question).toContainText("This can't be undone.")
  await question.getByRole('button', { name: 'Keep it' }).click()
  await expect(question).toBeHidden()
  await expect(clear).toBeFocused()
  await clear.click()
  await question.getByRole('button', { name: 'Clear it' }).click()
  await expect(page.getByText('Cleared.', { exact: true })).toBeVisible()
  await expect(clear).toHaveCount(0)
  await page.goto('/words')
  await expect(page.getByText('Words you practise will show up here.')).toBeVisible()
})

test('signing out waits for unsaved changes', async ({ learner: page }) => {
  await page.route('**/api/chapters/**', (r) => r.abort())
  await page.goto('/chapters/cafe/mission')
  await tap(page, 'I did it')
  await toSettings(page)
  await tap(page, 'Sign out')
  const question = page.getByRole('dialog')
  await expect(question).toContainText("aren't saved yet")
  await question.getByRole('button', { name: 'Stay signed in' }).click()
  await page.unroute('**/api/chapters/**')
  await tap(page, 'Sign out')
  await expect(link(page, 'Sign in')).toBeVisible()
  // It was sent before signing out.
  await page.goto('/sign-in?returnTo=/path')
  await page.getByLabel('Your passcode').fill('testcode-1')
  await tap(page, 'Open')
  await expect(link(page, /At the café/)).toContainText('1 of 7')
})

test('signing out can drop unsaved changes, if asked to', async ({ learner: page }) => {
  await page.route('**/api/chapters/**', (r) => r.abort())
  await page.goto('/chapters/cafe/mission')
  await tap(page, 'I did it')
  await toSettings(page)
  await tap(page, 'Sign out')
  await page.getByRole('button', { name: 'Sign out anyway' }).click()
  await expect(link(page, 'Sign in')).toBeVisible()
  await expect(page.getByText('Not saved yet')).toHaveCount(0)
})

test('signing out without a connection says so', async ({ learner: page }) => {
  await page.goto('/settings')
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await page.context().setOffline(true)
  await tap(page, 'Sign out')
  await expect(page.getByRole('alert')).toContainText("Can't reach the server")
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeEnabled()
})

test('"This looks wrong" shows for the passcode holder and not for guests', async ({ guest: page, site }) => {
  const wrong = page.getByRole('button', { name: 'This looks wrong' })
  await page.goto('/chapters/cafe/phrases')
  await expect(heading(page, 'Ordering one thing')).toBeVisible()
  await expect(wrong).toHaveCount(0)
  await page.request.post(`${site.url}/api/login`, { data: { passcode: 'testcode-1' } })
  await page.reload()
  await expect(wrong).toBeVisible()
})

test('Reports lists text, note, page and date, and can remove one', async ({ learner: page }) => {
  await page.goto('/chapters/cafe/phrases')
  await tap(page, 'This looks wrong')
  await page.getByLabel(/What looks wrong/).fill('Too formal?')
  await tap(page, 'Save')
  await toSettings(page)
  await link(page, 'Finnish to check (1)').click()
  const report = page.getByRole('listitem').filter({ hasText: 'Too formal?' })
  await expect(report).toContainText('kahvi')
  await expect(report).toContainText(String(new Date().getFullYear()))
  await expect(report.getByRole('link', { name: '/chapters/cafe/phrases' })).toBeVisible()
  await report.getByRole('button', { name: 'Remove' }).click()
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
})
