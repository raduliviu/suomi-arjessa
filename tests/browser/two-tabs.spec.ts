import type { Page } from '@playwright/test'
import { answer, expect, noVoices, tap, test } from './fixtures.ts'

const at = '2026-12-01T10:00:00.000Z'
const seen = {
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
async function secondTab(page: Page) {
  const other = await page.context().newPage()
  await other.addInitScript(noVoices)
  return other
}
interface Saved {
  cards: Record<string, { reps: number }>
  steps: { cafe: Record<string, { done: boolean; position: number }> }
}
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('suomi-guest')!) as Saved)
const save = (page: Page, cards: object, steps: object) =>
  page.evaluate((s) => localStorage.setItem('suomi-guest', s), JSON.stringify({ version: 1, cards, steps }))

test('an old tab cannot take back a step finished in another', async ({ guest: page }) => {
  await page.goto('/chapters/cafe/phrases')
  await tap(page, 'Next')
  const other = await secondTab(page)
  await other.goto('/today')
  await save(other, {}, { cafe: { phrases: { done: true, position: 0, updatedAt: at } } })
  await tap(page, 'Next')
  await expect(page.getByRole('progressbar', { name: '3 of 32' })).toBeVisible()
  expect((await saved(page)).steps.cafe.phrases!.done).toBe(true)
})

test('an old tab cannot move your place back', async ({ guest: page }) => {
  await page.goto('/chapters/cafe/phrases')
  const other = await secondTab(page)
  await other.goto('/chapters/cafe/phrases')
  for (let k = 0; k < 4; k++) await tap(other, 'Next')
  await tap(page, 'Next')
  expect((await saved(page)).steps.cafe.phrases!.position).toBe(4)
})

test('a word reviewed in one tab is not asked again in the other', async ({ guest: page }) => {
  await page.goto('/')
  await save(page, { kahvi: seen, tee: { ...seen, due: '2026-12-02T10:00:00.000Z' } }, {})
  await page.goto('/words/review')
  const other = await secondTab(page)
  await other.goto('/words/review')
  for (const w of ['kahvi', 'tee']) {
    await answer(other, w)
    await tap(other, 'Next')
  }
  await expect(other.getByText('All caught up.')).toBeVisible()
  // This tab was still showing the first word. Its answer adds to the other tab's, and the second word is skipped.
  await answer(page, 'kahvi')
  await tap(page, 'Next')
  await expect(page.getByText('All caught up.')).toBeVisible()
  const { cards } = await saved(page)
  expect([cards.kahvi!.reps, cards.tee!.reps]).toEqual([3, 2])
})

test('an open page shows what another tab did', async ({ guest: page }) => {
  await page.goto('/path')
  const other = await secondTab(page)
  await other.goto('/chapters/cafe/mission')
  await tap(other, 'I did it')
  await expect(page.getByRole('link', { name: /At the café/ })).toContainText('1 of 7')
})

test('signed in, coming back to an old tab fetches what was done elsewhere', async ({ learner: page }) => {
  const other = await secondTab(page)
  await other.goto('/chapters/cafe/mission')
  await tap(other, 'I did it')
  await expect(other.getByRole('button', { name: 'Done! Tap to undo' })).toBeVisible()
  await expect
    .poll(async () => (await (await page.request.get('/api/state')).json()).steps.cafe?.mission?.done)
    .toBe(true)
  // Headless tabs never lose focus, so this stands in for switching back.
  await page.evaluate(() => dispatchEvent(new Event('focus')))
  await expect(page.getByRole('link', { name: /^Order a real coffee/ })).toContainText('Done')
})
