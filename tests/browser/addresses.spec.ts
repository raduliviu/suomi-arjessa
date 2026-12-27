import type { Page } from '@playwright/test'
import { answer, expect, noVoices, PASSCODE, preview, tap, test } from './fixtures.ts'

const pages: [address: string, heading: string, title: string][] = [
  ['/today', 'Today', 'Today · Suomi arjessa'],
  ['/path', 'Path', 'Path · Suomi arjessa'],
  ['/words', 'Words', 'Words · Suomi arjessa'],
  ['/settings', 'Settings', 'Settings · Suomi arjessa'],
  ['/chapters/cafe', 'Kahvilassa', 'At the café · Suomi arjessa'],
  ['/chapters/cafe/listen', 'Listen in', 'Listen in · At the café · Suomi arjessa'],
  ['/chapters/cafe/phrases', 'Ordering one thing', 'Phrases · At the café · Suomi arjessa'],
  ['/chapters/cafe/pattern', 'One coffee, two coffees', 'One coffee, two coffees · At the café · Suomi arjessa'],
  ['/chapters/cafe/ear', 'Train your ear', 'Train your ear · At the café · Suomi arjessa'],
  ['/chapters/cafe/roleplay', 'Order from the barista', 'Order from the barista · At the café · Suomi arjessa'],
  ['/chapters/cafe/quick', 'Quick round', 'Quick round · At the café · Suomi arjessa'],
  ['/chapters/cafe/mission', 'Your mission', 'Order a real coffee · At the café · Suomi arjessa'],
  ['/words/review', 'Review', 'Review · Suomi arjessa'],
  ['/sign-in', 'Hei!', 'Sign in · Suomi arjessa'],
]
const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })
const signIn = async (page: Page) => {
  await page.getByLabel('Your passcode').fill(PASSCODE)
  await tap(page, 'Open')
}

test('every page opens from its address and survives a reload', async ({ guest: page }) => {
  for (const [address, name, title] of pages) {
    await page.goto(address)
    await expect(heading(page, name), address).toBeVisible()
    await expect(page, address).toHaveTitle(title)
    await page.reload()
    await expect(heading(page, name), address).toBeVisible()
    expect(new URL(page.url()).pathname).toBe(address)
  }
})

test('back and forward move between pages', async ({ guest: page }) => {
  await page.goto('/chapters/cafe')
  await page.getByRole('link', { name: /^Listen in/ }).click()
  await expect(heading(page, 'Listen in')).toBeVisible()
  await page.goBack()
  await expect(heading(page, 'Kahvilassa')).toBeVisible()
  await page.goForward()
  await expect(heading(page, 'Listen in')).toBeVisible()
})

test('back restores the scroll position', async ({ guest: page }) => {
  await page.setViewportSize({ width: 375, height: 500 })
  await page.goto('/chapters/cafe')
  const mission = page.getByRole('link', { name: /^Order a real coffee/ })
  await mission.scrollIntoViewIfNeeded()
  const before = await page.evaluate(() => scrollY)
  expect(before).toBeGreaterThan(100)
  await mission.click()
  await expect(heading(page, 'Your mission')).toBeVisible()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.goBack()
  await expect(heading(page, 'Kahvilassa')).toBeVisible()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(before)
})

test('unknown chapters, steps and pages say not found, with a link to Today', async ({ guest: page }) => {
  for (const address of ['/chapters/hello', '/chapters/cafe/dance', '/chapters/hello/listen', '/nope', '/a/b/c/d']) {
    await page.goto(address)
    await expect(heading(page, 'Not found'), address).toBeVisible()
    await expect(page, address).toHaveTitle('Not found · Suomi arjessa')
    await page.getByRole('link', { name: 'Go to Today' }).click()
    await expect(heading(page, 'Today')).toBeVisible()
    await expect(page).toHaveTitle('Today · Suomi arjessa')
  }
})

test('signing in returns to the page you came from', async ({ guest: page }) => {
  await page.goto('/settings')
  await page.getByRole('link', { name: 'Sign in' }).click()
  await signIn(page)
  await expect(heading(page, 'Settings')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
  // Signed in, the sign-in page and the welcome page lead on to Today.
  for (const address of ['/sign-in', '/']) {
    await page.goto(address)
    await expect(heading(page, 'Today')).toBeVisible()
  }
})

test('a foreign return address leads to Today', async ({ guest: page, site }) => {
  for (const evil of ['https://evil.example', '//evil.example', '/\\evil.example']) {
    await page.goto(`/sign-in?returnTo=${encodeURIComponent(evil)}`)
    await signIn(page)
    await expect(heading(page, 'Today')).toBeVisible()
    expect(page.url()).toBe(`${site.url}/today`)
    await page.context().clearCookies()
  }
})

test('/reports is not found for a guest, and works with the passcode', async ({ guest: page }) => {
  await page.goto('/reports')
  await expect(heading(page, 'Not found')).toBeVisible()
  await expect(page).toHaveTitle('Not found · Suomi arjessa')
  await page.goto('/sign-in?returnTo=/reports')
  await signIn(page)
  await expect(page.getByText('Nothing here yet.')).toBeVisible()
})

test('a session that ends mid-lesson loses nothing', async ({ learner: page }) => {
  await page.goto('/chapters/cafe/phrases')
  for (let k = 0; k < 4; k++) await tap(page, 'Next')
  await page.context().clearCookies()
  await answer(page, 'kahvi')
  await expect(heading(page, 'Hei!')).toBeVisible()
  await signIn(page)
  await expect(heading(page, 'Ordering one thing')).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/chapters/cafe/phrases')
  const state = await (await page.request.get('/api/state')).json()
  expect(state.cards.kahvi).toMatchObject({ reps: 1 })
  expect(state.steps.cafe.phrases.position).toBe(4)
})

test('guest progress is untouched by signing in and out', async ({ guest: page }) => {
  await page.goto('/chapters/cafe/mission')
  await tap(page, 'I did it')
  const mission = page.getByRole('link', { name: /^Order a real coffee/ })
  await page.goto('/chapters/cafe')
  await expect(mission).toContainText('Done')
  await page.goto('/sign-in?returnTo=/chapters/cafe')
  await signIn(page)
  await expect(mission).not.toContainText('Done')
  await page.goto('/settings')
  await tap(page, 'Sign out')
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible()
  await page.goto('/chapters/cafe')
  await expect(mission).toContainText('Done')
})

test('focus moves to the new page, unless it puts the cursor somewhere itself', async ({ guest: page }) => {
  await page.goto('/today')
  await page.getByRole('link', { name: 'Words' }).press('Enter')
  await expect(heading(page, 'Words')).toBeVisible()
  await expect(page.locator('main')).toBeFocused()
  await page.goto('/chapters/cafe')
  await page.getByRole('link', { name: /^Order from the barista/ }).press('Enter')
  await expect(page.getByRole('textbox')).toBeFocused()
})

test('the preview file works from disk', async ({ page }) => {
  await page.addInitScript(noVoices)
  await page.goto(`${preview}#/words`)
  await expect(heading(page, 'Words')).toBeVisible()
  await page.reload()
  await expect(heading(page, 'Words')).toBeVisible()
  await page.goto(`${preview}#/chapters/cafe/mission`)
  await tap(page, 'I did it')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Done! Tap to undo' })).toBeVisible()
})

test('pages not opened yet still open without a connection', async ({ guest: page }) => {
  await page.goto('/today')
  await page.waitForLoadState('networkidle')
  await page.context().setOffline(true)
  await page.getByRole('link', { name: 'Words' }).click()
  await expect(page.getByText('Words you practise will show up here.')).toBeVisible()
})

test('a page that cannot load says so, and can be tried again', async ({ guest: page }) => {
  await page.route(/assets\/words-.*\.js/, (r) => r.abort())
  await page.goto('/words')
  await expect(page.getByRole('heading', { name: "This page didn't open" })).toBeVisible()
  await page.unroute(/assets\/words-.*\.js/)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('Words you practise will show up here.')).toBeVisible()
})
