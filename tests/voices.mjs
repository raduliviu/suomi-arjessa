// Run with: npm run build:preview && node tests/voices.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const fake = (list) => {
  const voices = list.map(([name, lang]) => ({ name, lang }))
  window.spoken = []
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
  // Like a real browser, the list is empty at first.
  const s = Object.assign(new EventTarget(), { ready: false, getVoices() { return this.ready ? voices : [] }, cancel() {}, speak(u) { window.spoken.push([u.voice.name, u.text]) } })
  Object.defineProperty(window, 'speechSynthesis', { value: s })
  setTimeout(() => { s.ready = true; s.dispatchEvent(new Event('voiceschanged')) }, 100)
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
  const page = await open([['Anna', 'de-DE'], ['Eddy (Finnish (Finland))', 'fi-FI'], ['Filippa', 'fil-PH'], ['Satu', 'fi-FI']])
  const menu = page.getByLabel('Voice', { exact: true })
  await menu.waitFor()
  assert.deepEqual(await menu.locator('option').allInnerTexts(), ['Eddy', 'Satu'])
  await menu.selectOption('Satu')
  assert.deepEqual(await page.evaluate(() => window.spoken), [['Satu', 'Hei! Kaksi kahvia, kiitos.']])
  await page.reload(); await menu.waitFor()
  assert.equal(await menu.inputValue(), 'Satu')
  await page.getByRole('button', { name: /^Words/ }).click()
  await page.getByRole('button', { name: 'Listen: kahvi', exact: true }).click()
  assert.deepEqual(await page.evaluate(() => window.spoken), [['Satu', 'kahvi']])
  await page.screenshot({ path: new URL('../shots/voices.png', import.meta.url).pathname })

  const one = await open([['Satu', 'fi-FI']])
  await one.getByRole('button', { name: /^Words/ }).click()
  await one.getByRole('button', { name: 'Listen: kahvi', exact: true }).waitFor()
  assert.equal(await one.getByLabel('Voice', { exact: true }).count(), 0)
  console.log('Voice check passed')
} finally { await browser.close() }
