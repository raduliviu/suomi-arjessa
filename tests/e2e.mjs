// Run with: npm run build && node tests/e2e.mjs
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const { chromium } = createRequire(import.meta.url)('playwright')

mkdirSync('shots', { recursive: true })
const PORT = '8799',
  url = `http://localhost:${PORT}`
const server = spawn('node', ['server/main.ts'], {
  env: { ...process.env, PORT, APP_PASSCODE: 'testcode-1', DB_PATH: join(mkdtempSync(join(tmpdir(), 'fi-')), 'p.db') },
  stdio: ['ignore', 'pipe', 'inherit'],
})
await new Promise((r) => server.stdout.once('data', r))
const browser = await chromium.launch()
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  ctx.setDefaultTimeout(6000)
  // Hide this computer's Finnish voices, so the app shows the text. voices.mjs covers sound.
  await ctx.addInitScript(() => {
    SpeechSynthesis.prototype.getVoices = () => []
  })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const tap = (name) => page.getByRole('button', { name, exact: true }).click()
  const type = async (t) => {
    await page.getByRole('textbox').fill(t)
    await tap('Check')
  }
  const shot = (n) => page.screenshot({ path: `shots/${n}.png`, fullPage: true })

  await page.goto(url)
  await page.getByLabel('Your passcode').fill('wrong')
  await tap('Open')
  await page.getByRole('alert').waitFor()
  await page.getByLabel('Your passcode').fill('testcode-1')
  await tap('Open')
  await page.getByRole('heading', { name: 'Kahvilassa' }).waitFor()
  await shot('home')
  const step = (name) => page.getByRole('button', { name }).click()
  const build = async (...tiles) => {
    for (const x of tiles) await tap(x)
    await tap('Check')
  }
  const right = () => page.getByText('Oikein! Correct.').waitFor()

  await step(/^Listen in/)
  assert.equal(await page.getByText('Kaksi kahvia ja yksi pulla', { exact: false }).count(), 1)
  await tap('Two coffees and a bun')
  await tap('Everyday speech')
  await page.getByText('Kaks kahvia ja yks pulla', { exact: false }).waitFor()
  await tap('English')
  await tap('By card')
  await shot('listen')
  await tap('Next: phrases')

  for (let k = 0; k < 4; k++) {
    if (k === 3) await shot('card')
    await tap('Next')
  }
  await type('KAHVI ')
  await right()
  await tap('Next')
  await tap("I don't remember")
  await page.getByText('pulla', { exact: true }).waitFor()
  await tap('Next')
  await type('kiitos')
  await right()
  await tap('Next')
  await page.getByRole('button', { name: 'saisinko', exact: true }).click()
  await shot('build')
  await tap('kahvin')
  await tap('Check')
  await right()
  await tap('Next')

  // Leaving halfway resumes at the same place.
  await page.waitForTimeout(200)
  await page.reload()
  await page.getByText('Continue at 9 of 32').waitFor()
  await step(/^Phrases/)
  for (let k = 0; k < 4; k++) await tap('Next')
  await tap('What would you like?')
  await right()
  await tap('Next')
  await tap('Here you are!')
  await page.getByText('It means: Anything else?').waitFor()
  await shot('wrong')
  await tap('Next')
  await tap('By card or in cash?')
  await tap('Next')
  await tap('Here you are!')
  await tap('Next')
  for (let k = 0; k < 5; k++) await tap('Next')
  for (const w of ['tee', 'yks', 'kaksi', 'korvapuusti']) {
    await type(w)
    await right()
    await tap('Next')
  }
  await build('kaksi', 'kahvia', 'kiitos')
  await right()
  await tap('Next')
  for (let k = 0; k < 3; k++) await tap('Next')
  await build('ei', 'muuta', 'kiitos')
  await tap('Next')
  await build('paljonko', 'se', 'maksaa')
  await tap('Next')
  await build('kortilla', 'kiitos')
  await right()
  await tap('Next')
  await tap('Next: one coffee, two coffees')

  await tap('The word gets a new ending')
  await tap('One more')
  assert.equal((await page.locator('.order .big').innerText()).trim(), 'kaksi kahvia')
  await shot('pattern')
  await tap('Try it yourself')
  await type('kahvia')
  await right()
  await tap('Next')
  await type('korvapuusti')
  await tap('Next')
  await type('pullaa')
  await tap('Next')
  await type('teeta')
  await page.getByText('Almost. Mind the dots.').waitFor()
  await tap('This looks wrong')
  await page.getByLabel(/What looks wrong/).fill('Is this natural?')
  await tap('Save')
  await tap('Next')
  await tap('Next: train your ear')
  await tap('Next: order from the barista')

  const say = async (x) => {
    await page.getByRole('textbox').fill(x)
    await tap('Say it')
  }
  await say('one coffee')
  await page.getByText('Anteeksi, mitä saisi olla?').first().waitFor()
  await tap('Help me')
  await page.getByText('Saisinko kahvin ja pullan?').waitFor()
  await shot('barista')
  await say('Yksi kahvi ja yksi pulla, kiitos')
  await say('ei muuta')
  await page.getByText('Viisi euroa.', { exact: false }).first().waitFor()

  // A dropped connection is reported and then recovers.
  await ctx.setOffline(true)
  await say('kortilla')
  await page.getByText('You got exactly what you wanted.').waitFor()
  await page.getByText('Not saved yet').waitFor()
  await shot('barista-done')
  await ctx.setOffline(false)
  await page.getByText('Not saved yet').waitFor({ state: 'detached', timeout: 10000 })
  await tap('Order something else')
  await say('kaksi kahvi kiitos')
  await page.getByText('Kaksi kahvia. Tuleeko muuta?').first().waitFor()
  await say('ei')
  await say('kortilla')
  await page.getByText('After kaksi, kahvi becomes kahvia', { exact: false }).waitFor()
  await tap('Next: quick round')

  const means = {
    'Could I have a coffee?': 'Saisinko kahvin?',
    'Anything else?': 'Tuleeko muuta?',
    'Nothing else, thanks.': 'Ei muuta, kiitos.',
    'Two coffees, please.': 'Kaksi kahvia, kiitos.',
    'By card or in cash?': 'Kortilla vai käteisellä?',
    'By card, please.': 'Kortilla, kiitos.',
    'How much is it?': 'Paljonko se maksaa?',
    'What would you like?': 'Mitä saisi olla?',
  }
  for (const start of ['Start', 'Go again']) {
    await tap(start)
    for (let k = 0; k < 8; k++) await tap(means[await page.locator('h1').innerText()])
  }
  await page.getByText('Round 2').waitFor()
  await shot('quick')
  await tap('Next: order a real coffee')
  await page.getByText('Voidaanko puhua suomea?').waitFor()
  await tap('I did it')
  await shot('mission')

  // The missed word is due once its short wait is over, even on another device.
  const other = await browser.newContext({
    viewport: { width: 1200, height: 800 },
    storageState: await ctx.storageState(),
  })
  other.setDefaultTimeout(6000)
  const laptop = await other.newPage()
  await laptop.clock.install({ time: Date.now() + 5 * 60_000 })
  await laptop.goto(url)
  await laptop.getByRole('button', { name: /^Review/ }).click()
  await laptop.getByRole('heading', { name: 'sweet bun' }).waitFor()
  await laptop.getByRole('textbox').fill('pulla')
  await laptop.getByRole('button', { name: 'Check' }).click()
  await laptop.getByText('Oikein! Correct.').waitFor()
  await laptop.goto(url)
  await laptop.getByText('Your list to check (1)').waitFor()
  await laptop.screenshot({ path: 'shots/laptop.png' })

  for (const w of [360]) {
    await page.setViewportSize({ width: w, height: 740 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll')
  }
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto(url)
  await page.getByRole('heading', { name: 'Kahvilassa' }).waitFor()
  await shot('dark')
  assert.deepEqual(errors, [])
  console.log('Browser check passed')
} finally {
  await browser.close()
  server.kill()
}
