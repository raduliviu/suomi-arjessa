import type { Page } from '@playwright/test'
import { expect, say, step, tap, test } from './fixtures.ts'

// Uses the single-file preview, so it needs `pnpm run build:preview` first.
const preview = new URL('../../dist-preview/index.html', import.meta.url).href
type Spoken = { spoken: [voice: string, text: string][] }
const spoken = (page: Page) => page.evaluate(() => (window as unknown as Spoken).spoken)
const last = async (page: Page) => (await spoken(page)).at(-1)

/** Stand-in voices. Like a real browser, the list is empty at first. */
const fakeVoices = (list: [string, string][]) => {
  const voices = list.map(([name, lang]) => ({ name, lang }))
  const said: [string, string][] = []
  class Utterance {
    voice?: { name: string }
    onend?: () => void
    text: string
    constructor(text: string) {
      this.text = text
    }
  }
  const synth = Object.assign(new EventTarget(), {
    ready: false,
    getVoices() {
      return this.ready ? voices : []
    },
    cancel() {},
    speak(u: Utterance) {
      said.push([u.voice!.name, u.text])
      if (u.onend) setTimeout(() => u.onend!(), 5)
    },
  })
  Object.assign(window, { spoken: said, SpeechSynthesisUtterance: Utterance })
  Object.defineProperty(window, 'speechSynthesis', { value: synth })
  setTimeout(() => {
    synth.ready = true
    synth.dispatchEvent(new Event('voiceschanged'))
  }, 100)
}
const two: [string, string][] = [
  ['Anna', 'de-DE'],
  ['Eddy (Finnish (Finland))', 'fi-FI'],
  ['Filippa', 'fil-PH'],
  ['Satu', 'fi-FI'],
]
const open = async (page: Page, voices = two) => {
  await page.addInitScript(fakeVoices, voices)
  await page.goto(preview)
}
const menu = (page: Page) => page.getByLabel('Voice', { exact: true })

test('only Finnish voices are offered, and the choice is kept', async ({ page }) => {
  await open(page)
  await expect(menu(page).locator('option')).toHaveText(['Eddy', 'Satu'])
  await menu(page).selectOption('Satu')
  expect(await spoken(page)).toEqual([['Satu', 'Hei! Kaksi kahvia, kiitos.']])
  await page.reload()
  await expect(menu(page)).toHaveValue('Satu')
})

test('text stays hidden while listening', async ({ page }) => {
  await open(page)
  await menu(page).selectOption('Satu')
  await page.reload()
  await step(page, /^Listen in/)
  await expect(page.getByRole('button', { name: 'Play the conversation' })).toBeVisible()
  await expect(page.getByText('Tuleeko muuta?')).toHaveCount(0)
  await tap(page, 'Play the conversation')
  await expect.poll(async () => (await spoken(page)).length).toBe(8)
  expect((await spoken(page)).slice(0, 2).map(([v]) => v)).toEqual(['Eddy (Finnish (Finland))', 'Satu'])
  await tap(page, 'One tea')
  await expect(page.getByText('Tuleeko muuta?')).toBeVisible()
})

test('ear training, 8 of 8', async ({ page }) => {
  await open(page)
  await step(page, /^Train your ear/)
  await tap(page, 'Test my ear')
  for (let k = 0; k < 8; k++) {
    await expect(page.getByText(/^(Oikein|It was)/)).toHaveCount(0)
    await tap(page, 'Play the word')
    await tap(page, (await last(page))![1])
    await tap(page, 'Next')
  }
  await expect(page.getByText('You heard 8 of 8')).toBeVisible()
})

test('the barista speaks with the chosen voice', async ({ page }) => {
  await open(page)
  await menu(page).selectOption('Satu')
  await step(page, /^Order from the barista/)
  await say(page, 'kaksi kahvia, kiitos')
  await expect.poll(() => last(page)).toEqual(['Satu', 'Kaksi kahvia. Tuleeko muuta?'])
})

test('one voice shows no menu', async ({ page }) => {
  await open(page, [['Satu', 'fi-FI']])
  await step(page, /^Listen in/)
  await expect(page.getByRole('button', { name: 'Play the conversation' })).toBeVisible()
  await expect(menu(page)).toHaveCount(0)
})
