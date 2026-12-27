import type { Page } from '@playwright/test'
import { answer, expect, onward, playPhrases, quickRound, say, tap, test } from './fixtures.ts'

test('a guest finishes the whole café, closes the browser, and it is all still done', async ({ guest: page }) => {
  await page.goto('/')
  await onward(page, 'Try the café')
  await tap(page, 'Two coffees and a bun')
  await tap(page, 'By card')
  await onward(page, 'Next: phrases')
  await playPhrases(page)
  await onward(page, 'Next: one coffee, two coffees')
  await tap(page, 'The word gets a new ending')
  await tap(page, 'Try it yourself')
  for (const w of ['kahvia', 'korvapuustia', 'pullaa', 'teetä']) {
    await answer(page, w)
    await tap(page, 'Next')
  }
  await onward(page, 'Next: train your ear')
  await onward(page, 'Next: order from the barista')
  await say(page, 'Yksi kahvi ja yksi pulla, kiitos')
  await say(page, 'ei muuta')
  await say(page, 'kortilla')
  await onward(page, 'Next: quick round')
  await tap(page, 'Start')
  await quickRound(page)
  await onward(page, 'Next: order a real coffee')
  await tap(page, 'I did it')

  const later = await page.context().newPage()
  await page.close()
  await later.goto('/path')
  await expect(later.getByRole('link', { name: /At the café/ })).toContainText('7 of 7')
  await later.goto('/today')
  await expect(later.getByText("You've finished everything here so far.")).toBeVisible()
})

/** Tabs to something by its name, then presses Enter. Fails if it can't be reached or can't be seen. */
async function press(page: Page, name: string) {
  const focused = page.locator(':focus')
  for (let k = 0; k < 40; k++) {
    const text = (await focused.count()) ? await focused.evaluate((e) => (e.id === 'main' ? '' : e.textContent)) : ''
    if (text === name) {
      await expect(focused).toBeInViewport()
      await page.keyboard.press('Enter')
      return
    }
    await page.keyboard.press('Tab')
  }
  throw new Error(`"${name}" can't be reached with Tab`)
}
async function type(page: Page, text: string) {
  await expect(page.getByRole('textbox')).toBeFocused()
  await page.keyboard.type(text)
  await page.keyboard.press('Enter')
}

test('the whole of Listen in and Phrases works with the keyboard alone', async ({ guest: page }) => {
  await page.goto('/')
  await press(page, 'Try the café')
  await expect(page.getByRole('heading', { name: 'Listen in' })).toBeVisible()
  await press(page, 'Two coffees and a bun')
  await press(page, 'By card')
  await press(page, 'Next: phrases')
  await expect(page.getByRole('heading', { name: 'Ordering one thing' })).toBeVisible()
  await press(page, 'Next')
  // The next card is read from its start, and not from wherever the old button was.
  await expect(page.locator('#main')).toBeFocused()
  const next = (n: number) => Array<string>(n).fill('Next')
  for (const name of next(3)) await press(page, name)
  for (const w of ['kahvi', 'pulla', 'kiitos']) {
    await type(page, w)
    await press(page, 'Next')
  }
  for (const t of ['saisinko', 'kahvin', 'Check', ...next(5)]) await press(page, t)
  for (const t of ['What would you like?', 'Anything else?', 'By card or in cash?', 'Here you are!']) {
    await press(page, t)
    await press(page, 'Next')
  }
  for (const name of next(5)) await press(page, name)
  for (const w of ['tee', 'yksi', 'kaksi', 'korvapuusti']) {
    await type(page, w)
    await press(page, 'Next')
  }
  for (const t of ['kaksi', 'kahvia', 'kiitos', 'Check', ...next(4)]) await press(page, t)
  for (const t of ['ei', 'muuta', 'kiitos', 'Check', 'Next']) await press(page, t)
  for (const t of ['paljonko', 'se', 'maksaa', 'Check', 'Next']) await press(page, t)
  for (const t of ['kortilla', 'kiitos', 'Check', 'Next']) await press(page, t)
  await expect(page.getByRole('heading', { name: 'Phrases done' })).toBeVisible()
  await press(page, 'Next: one coffee, two coffees')
  await expect(page.getByRole('heading', { name: 'One coffee, two coffees' })).toBeVisible()
})
