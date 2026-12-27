// Run with: npm run build:preview && node tests/voices.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const fake = (list) => {
  const voices = list.map(([name, lang]) => ({ name, lang }))
  window.spoken = []
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text
    }
  }
  // Like a real browser, the list is empty at first.
  const s = Object.assign(new EventTarget(), {
    ready: false,
    getVoices() {
      return this.ready ? voices : []
    },
    cancel() {},
    speak(u) {
      window.spoken.push([u.voice.name, u.text])
      if (u.onend) setTimeout(() => u.onend(), 5)
    },
  })
  Object.defineProperty(window, 'speechSynthesis', { value: s })
  setTimeout(() => {
    s.ready = true
    s.dispatchEvent(new Event('voiceschanged'))
  }, 100)
}
const url = new URL('../dist-preview/index.html', import.meta.url).href
const browser = await chromium.launch()
const open = async (list) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  ctx.setDefaultTimeout(5000)
  await ctx.addInitScript(fake, list)
  const page = await ctx.newPage()
  await page.goto(url)
  return page
}
try {
  const page = await open([
    ['Anna', 'de-DE'],
    ['Eddy (Finnish (Finland))', 'fi-FI'],
    ['Filippa', 'fil-PH'],
    ['Satu', 'fi-FI'],
  ])
  const menu = page.getByLabel('Voice', { exact: true })
  await menu.waitFor()
  assert.deepEqual(await menu.locator('option').allInnerTexts(), ['Eddy', 'Satu'])
  await menu.selectOption('Satu')
  assert.deepEqual(await page.evaluate(() => window.spoken), [['Satu', 'Hei! Kaksi kahvia, kiitos.']])
  await page.reload()
  await menu.waitFor()
  assert.equal(await menu.inputValue(), 'Satu')
  const tap = (name) => page.getByRole('button', { name, exact: true }).click()
  await page.getByRole('button', { name: /^Listen in/ }).click()
  assert.equal(await page.getByText('Tuleeko muuta?').count(), 0, 'text stays hidden while listening')
  await tap('Play the conversation')
  await page.waitForFunction(() => window.spoken.length === 8)
  assert.deepEqual(
    (await page.evaluate(() => window.spoken)).slice(0, 2).map(([v]) => v),
    ['Eddy (Finnish (Finland))', 'Satu'],
  )
  await tap('One tea')
  await page.getByText('Tuleeko muuta?').waitFor()

  await tap('← Café')
  await page.getByRole('button', { name: /^Train your ear/ }).click()
  await tap('Test my ear')
  for (let k = 0; k < 8; k++) {
    assert.equal(await page.locator('.feedback').count(), 0)
    await tap('Play the word')
    await tap((await page.evaluate(() => window.spoken.at(-1)))[1])
    await tap('Next')
  }
  await page.getByText('You heard 8 of 8').waitFor()

  await tap('Next: order from the barista')
  await page.getByRole('textbox').fill('kaksi kahvia, kiitos')
  await tap('Say it')
  assert.deepEqual(await page.evaluate(() => window.spoken.at(-1)), ['Satu', 'Kaksi kahvia. Tuleeko muuta?'])
  await page.screenshot({ path: new URL('../shots/voices.png', import.meta.url).pathname })

  const one = await open([['Satu', 'fi-FI']])
  await one.getByRole('button', { name: /^Listen in/ }).click()
  await one.getByRole('button', { name: 'Play the conversation' }).waitFor()
  assert.equal(await one.getByLabel('Voice', { exact: true }).count(), 0)
  console.log('Voice check passed')
} finally {
  await browser.close()
}
