// Run with: npm run build && node tests/e2e.mjs
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const { chromium } = createRequire(import.meta.url)('playwright')

mkdirSync('shots', { recursive: true })
const PORT = '8799', url = `http://localhost:${PORT}`
const server = spawn('node', ['server/main.ts'], { env: { ...process.env, PORT, APP_PASSCODE: 'testcode-1', DB_PATH: join(mkdtempSync(join(tmpdir(), 'fi-')), 'p.db') }, stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise((r) => server.stdout.once('data', r))
const browser = await chromium.launch()
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  ctx.setDefaultTimeout(6000)
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const tap = (name) => page.getByRole('button', { name, exact: true }).click()
  const type = async (t) => { await page.getByRole('textbox').fill(t); await tap('Check') }
  const shot = (n) => page.screenshot({ path: `shots/${n}.png`, fullPage: true })

  await page.goto(url)
  await page.getByLabel('Your passcode').fill('wrong'); await tap('Open')
  await page.getByRole('alert').waitFor()
  await page.getByLabel('Your passcode').fill('testcode-1'); await tap('Open')
  await page.getByRole('heading', { name: 'Kahvilassa' }).waitFor(); await shot('home')
  await page.getByRole('button', { name: /^Words/ }).click(); await shot('words')
  await tap('Next: one coffee, two coffees')
  await tap('One more'); assert.equal((await page.locator('.order .big').innerText()).trim(), 'kaksi kahvia'); await shot('grammar')
  await tap('tea'); assert.equal((await page.locator('.order .big').innerText()).trim(), 'kaksi teetä')
  await tap('Next: practice')

  await tap('coffee'); await tap('Next')
  await tap('milk'); await page.getByText('korvapuusti = cinnamon bun').waitFor(); await shot('wrong'); await tap('Next')
  await tap('two'); await tap('Next')
  await type('KAHVIA '); await page.getByText('Oikein! Correct.').waitFor(); await tap('Next')

  // Leaving halfway resumes at the same place.
  await page.waitForTimeout(200); await page.reload()
  await page.getByText('Continue at 5 of 13').waitFor(); await page.getByRole('button', { name: /^Practice/ }).click()
  await type('pullaa'); await tap('Next')
  await type('teeta'); await page.getByText('Almost. Mind the dots.').waitFor(); await shot('almost')
  await tap('This looks wrong'); await page.getByLabel(/What looks wrong/).fill('Is this natural?'); await tap('Save')

  // A dropped connection is reported and then recovers.
  await ctx.setOffline(true); await tap('Next')
  await page.getByText('Not saved yet').waitFor()
  await ctx.setOffline(false)
  await page.getByText('Not saved yet').waitFor({ state: 'detached', timeout: 10000 })

  await type('korvapuusti'); await tap('Next')
  await shot('say'); await tap("I've said it")
  await type('Paljonko se maksaa'); await tap('Next')
  await type('kaksi mehua'); await tap('Next')
  await tap('By card, please.'); await tap('Next')
  await type('Saisinko kahvin?'); await tap('Next')
  await tap("I've said it")
  await tap('See your mission'); await tap('I did it'); await shot('mission')

  // The missed word is due once its short wait is over, even on another device.
  const other = await browser.newContext({ viewport: { width: 1200, height: 800 }, storageState: await ctx.storageState() })
  other.setDefaultTimeout(6000)
  const laptop = await other.newPage()
  await laptop.clock.install({ time: Date.now() + 5 * 60_000 })
  await laptop.goto(url)
  await laptop.getByRole('button', { name: /^Review/ }).click()
  await laptop.getByRole('heading', { name: 'cinnamon bun' }).waitFor()
  await laptop.getByRole('textbox').fill('korvapuusti'); await laptop.getByRole('button', { name: 'Check' }).click()
  await laptop.getByText('Oikein! Correct.').waitFor()
  await laptop.goto(url); await laptop.getByText('Your list to check (1)').waitFor()
  await laptop.screenshot({ path: 'shots/laptop.png' })

  for (const w of [360]) {
    await page.setViewportSize({ width: w, height: 740 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll')
  }
  await page.emulateMedia({ colorScheme: 'dark' }); await page.goto(url); await page.getByRole('heading', { name: 'Kahvilassa' }).waitFor(); await shot('dark')
  assert.deepEqual(errors, [])
  console.log('Browser check passed')
} finally { await browser.close(); server.kill() }
