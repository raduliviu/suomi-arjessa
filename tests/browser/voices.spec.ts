import type { Page } from '@playwright/test'
import { expect, preview, say, tap, test } from './fixtures.ts'

type Spoken = { spoken: [voice: string, text: string][]; lineMs?: number }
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
      if (u.onend) setTimeout(() => u.onend!(), (window as unknown as Spoken).lineMs ?? 5)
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
const go = (page: Page, address: string) => page.goto(`${preview}#${address}`)
const open = async (page: Page, address: string, voices = two) => {
  await page.addInitScript(fakeVoices, voices)
  await go(page, address)
}
const menu = (page: Page) => page.getByLabel('Voice', { exact: true })

test('only Finnish voices are offered, and the choice is kept', async ({ page }) => {
  await open(page, '/settings')
  await expect(menu(page).locator('option')).toHaveText(['Eddy', 'Satu'])
  await menu(page).selectOption('Satu')
  expect(await spoken(page)).toEqual([['Satu', 'Hei! Kaksi kahvia, kiitos.']])
  await page.reload()
  await expect(menu(page)).toHaveValue('Satu')
})

test('text stays hidden while listening', async ({ page }) => {
  await open(page, '/chapters/cafe/listen')
  await menu(page).selectOption('Satu')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Play the conversation' })).toBeVisible()
  await expect(page.getByText('Tuleeko muuta?')).toHaveCount(0)
  await tap(page, 'Play the conversation')
  await expect.poll(async () => (await spoken(page)).length).toBe(8)
  expect((await spoken(page)).slice(0, 2).map(([v]) => v)).toEqual(['Eddy (Finnish (Finland))', 'Satu'])
  await tap(page, 'One tea')
  await expect(page.getByText('Tuleeko muuta?')).toBeVisible()
})

test('ear training, 8 of 8', async ({ page }) => {
  await open(page, '/chapters/cafe/ear')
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
  await open(page, '/settings')
  await menu(page).selectOption('Satu')
  await go(page, '/chapters/cafe/roleplay')
  await say(page, 'kaksi kahvia, kiitos')
  await expect.poll(() => last(page)).toEqual(['Satu', 'Kaksi kahvia. Tuleeko muuta?'])
})

test('one voice shows no menu', async ({ page }) => {
  await open(page, '/chapters/cafe/listen', [['Satu', 'fi-FI']])
  await expect(page.getByRole('button', { name: 'Play the conversation' })).toBeVisible()
  await expect(menu(page)).toHaveCount(0)
})

test('leaving a page stops the voice', async ({ page }) => {
  await open(page, '/chapters/cafe/listen')
  await page.evaluate(() => Object.assign(window, { lineMs: 300 }))
  await tap(page, 'Play the conversation')
  await page.getByRole('link', { name: 'Close and go back to At the café' }).click()
  await expect(page.getByRole('heading', { name: 'Kahvilassa' })).toBeVisible()
  const heard = (await spoken(page)).length
  await page.waitForTimeout(400)
  expect((await spoken(page)).length).toBe(heard)
  expect(heard).toBeLessThan(8)
})
