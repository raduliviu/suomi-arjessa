import type { Page } from '@playwright/test'
import { STEP_IDS, type StepId } from '../../content/steps.ts'
import { answer, expect, right, tap, test } from './fixtures.ts'

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })
const link = (page: Page, name: string | RegExp) => page.getByRole('link', { name })

/** Puts progress in the browser, as an earlier visit would have. */
async function visitedBefore(page: Page, steps: Partial<Record<StepId, object>>, hello: object = {}) {
  const saved = { version: 1, cards: {}, steps: { cafe: steps, hello } }
  await page.addInitScript((s) => {
    if (!localStorage.getItem('suomi-guest')) localStorage.setItem('suomi-guest', s)
  }, JSON.stringify(saved))
}
const done = (ids: readonly StepId[]) =>
  Object.fromEntries(ids.map((id) => [id, { done: true, position: 0, updatedAt: '2026-12-01T10:00:00.000Z' }]))

test('a new guest goes from Welcome into Read along', async ({ guest: page }) => {
  await page.goto('/')
  await expect(heading(page, 'Learn Finnish for everyday moments')).toBeVisible()
  await expect(page.getByText('No account needed')).toBeVisible()
  await expect(page.getByText(/checked by a Finnish speaker/)).toBeVisible()
  await expect(link(page, 'Sign in')).toBeVisible()
  await link(page, 'Start with Hello!').click()
  await expect(heading(page, 'Read along')).toBeVisible()
  await expect(page).toHaveURL(/\/chapters\/hello\/listen$/)
})

test('a returning guest sees Continue, which opens Today', async ({ guest: page }) => {
  await visitedBefore(page, done(['listen']))
  await page.goto('/')
  await expect(link(page, 'Start with Hello!')).toHaveCount(0)
  await link(page, 'Continue').click()
  await expect(heading(page, 'Today')).toBeVisible()
})

test('Today offers the next step', async ({ guest: page }) => {
  await page.goto('/today')
  await expect(page.getByRole('heading', { name: 'Read along' })).toBeVisible()
  await expect(link(page, 'Start')).toBeVisible()
  await visitedBefore(page, {
    ...done(['listen']),
    phrases: { done: false, position: 8, updatedAt: '2026-12-02T10:00:00.000Z' },
  })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Phrases' })).toBeVisible()
  await expect(page.getByText('Continue at 9 of 32')).toBeVisible()
  await link(page, 'Continue').click()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-label', '9 of 32')
})

test('Today shows review only when words are due', async ({ guest: page }) => {
  await page.goto('/chapters/cafe/pattern')
  await tap(page, 'The word gets a new ending')
  await tap(page, 'Try it yourself')
  await answer(page, 'kahvi')
  await page.goto('/today')
  await expect(heading(page, 'Today')).toBeVisible()
  await expect(link(page, /to review/)).toHaveCount(0)
  await page.clock.install({ time: Date.now() + 5 * 60_000 })
  await page.reload()
  const review = link(page, /^1 to review/)
  await expect(review).toContainText('Ready when you are')
  await review.click()
  // The rule is practised with a sentence the lesson didn't have.
  await expect(page.getByRole('heading', { name: 'three coffees' })).toBeVisible()
  await answer(page, 'kahvia')
  await right(page)
})

test('Today, everything finished', async ({ guest: page }) => {
  await visitedBefore(page, done(STEP_IDS), done(STEP_IDS))
  await page.goto('/today')
  await expect(page.getByText("You've finished everything here so far.")).toBeVisible()
  await expect(link(page, /^(Start|Continue)$/)).toHaveCount(0)
  await link(page, 'Do it again').click()
  await expect(heading(page, 'Order from the barista')).toBeVisible()
})

test('the guest card appears only with progress', async ({ guest: page }) => {
  await page.goto('/today')
  await expect(heading(page, 'Today')).toBeVisible()
  await expect(page.getByText('Keep your progress')).toHaveCount(0)
  await visitedBefore(page, done(['listen']))
  await page.reload()
  await expect(page.getByText('Keep your progress')).toBeVisible()
  await expect(page.getByText("It's only in this browser for now, and may be cleared.")).toBeVisible()
  await expect(page.getByRole('link', { name: 'Save with email' })).toBeVisible()
})

test('someone signed in sees no guest card', async ({ learner: page }) => {
  await page.goto('/chapters/cafe/mission')
  await tap(page, 'I did it')
  await link(page, 'Close and go back to At the café').click()
  await link(page, 'Today').click()
  await expect(heading(page, 'Today')).toBeVisible()
  await expect(page.getByText('Keep your progress')).toHaveCount(0)
})

test('with blocked storage, lessons work and the card says so', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError')
      },
    })
  })
  await page.goto('/chapters/cafe/mission')
  await tap(page, 'I did it')
  await link(page, 'Close and go back to At the café').click()
  await link(page, 'Today').click()
  await expect(page.getByText("This browser can't keep your progress.")).toBeVisible()
  await link(page, 'Path').click()
  await expect(link(page, /At the café/)).toContainText('1 of 6')
})

test('Path shows 12 chapters honestly', async ({ guest: page }) => {
  await visitedBefore(page, done(['listen']))
  await page.goto('/path')
  await expect(link(page, /2\. At the café/)).toContainText('1 of 6')
  await expect(link(page, /1\. Hello!/)).toContainText('0 of 6')
  const family = page.getByRole('listitem').filter({ hasText: 'Family and people' })
  await expect(family).toContainText('Coming')
  await expect(family).toContainText('Talk about your family')
  await expect(family.getByRole('link')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Stage 2: Daily life' })).toBeVisible()
  await expect(page.getByText('4 chapters, coming later')).toHaveCount(2)
  await expect(page.getByText('Food shopping')).toHaveCount(0)
  await link(page, /2\. At the café/).click()
  await expect(heading(page, 'Kahvilassa')).toBeVisible()
})

test('the chapter page says where it leads', async ({ guest: page }) => {
  await page.goto('/chapters/cafe')
  await expect(page.getByText('Order a drink and a bun, understand what staff ask you, and pay.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Your mission' })).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'Path' })).toBeVisible()
})

test('the menu marks the current page and suits the screen', async ({ guest: page }) => {
  const menu = page.getByRole('navigation', { name: 'Main' })
  await page.setViewportSize({ width: 375, height: 700 })
  await page.goto('/path')
  await expect(menu.getByRole('link', { name: 'Path' })).toHaveAttribute('aria-current', 'page')
  await expect(menu.getByRole('link', { name: 'Today' })).not.toHaveAttribute('aria-current')
  await expect(menu.getByRole('link', { name: 'Settings' })).toBeHidden()
  const low = (await menu.boundingBox())!
  expect(low.y + low.height).toBe(700)
  expect(low.width).toBe(375)
  // Settings has its own button on phones.
  await page.goto('/today')
  await page.getByRole('main').getByRole('link', { name: 'Settings' }).click()
  await expect(heading(page, 'Settings')).toBeVisible()

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/chapters/cafe')
  await expect(menu.getByRole('link', { name: 'Path' })).toHaveAttribute('aria-current', 'true')
  await expect(menu.getByRole('link', { name: 'Settings' })).toBeVisible()
  const side = (await menu.boundingBox())!
  expect([side.x, side.y, side.height]).toEqual([0, 0, 800])
  expect(side.width).toBeLessThan(300)
  await page.goto('/today')
  await expect(page.getByRole('main').getByRole('link', { name: 'Settings' })).toBeHidden()

  for (const address of ['/chapters/cafe/listen', '/words/review', '/sign-in', '/']) {
    await page.goto(address)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(menu, address).toHaveCount(0)
  }
})

test('nothing hides behind the bottom menu', async ({ guest: page }) => {
  await page.setViewportSize({ width: 375, height: 500 })
  for (const address of ['/path', '/chapters/cafe']) {
    await page.goto(address)
    await expect(page.getByRole('navigation')).toBeVisible()
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    const gap = await page.evaluate(() => {
      const last = [...document.querySelectorAll('main p, main a, main li')].map(
        (e) => e.getBoundingClientRect().bottom,
      )
      return document.querySelector('nav')!.getBoundingClientRect().top - Math.max(...last)
    })
    expect(gap, address).toBeGreaterThanOrEqual(0)
  }
})

test('the chapter page says the Finnish is unchecked', async ({ guest: page }) => {
  await page.goto('/chapters/cafe')
  await expect(page.getByText(/checked by a Finnish speaker/)).toBeVisible()
})
