import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test as base, expect, type Page } from '@playwright/test'

export { expect }
/** Whose account may open the reports. */
export const OWNER = 'owner@example.com'
/** The single-file preview. Needs `pnpm run build:preview` first. */
export const preview = new URL('../../dist-preview/index.html', import.meta.url).href

/** Hides this computer's Finnish voices, so the app shows the text. voices.spec.ts covers sound. */
export const noVoices = () => {
  SpeechSynthesis.prototype.getVoices = () => []
}

interface Site {
  url: string
  /** The newest code sent to an address, once it's there. */
  code: (email: string) => Promise<string>
  /** Lets the same address ask for a code again straight away. */
  forgetLimits: () => void
  /** Fills in the sign-in page. */
  signIn: (page: Page, email?: string) => Promise<void>
}

export const test = base.extend<{ site: Site; guest: Page; learner: Page }>({
  /** A server of its own, with an empty database, for each test. */
  // oxlint-disable-next-line no-empty-pattern -- Playwright requires a destructured first argument.
  site: async ({}, use) => {
    const folder = mkdtempSync(join(tmpdir(), 'suomi-'))
    const server = spawn('node', ['server/main.ts'], {
      env: { ...process.env, PORT: '0', OWNER_EMAIL: OWNER, DB_PATH: join(folder, 'progress.db') },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    let printed = ''
    server.stdout.on('data', (d: Buffer) => (printed += d.toString()))
    const code = async (email: string) => {
      const found = () => printed.split(`Code for ${email}: `).slice(1).at(-1)?.slice(0, 6)
      await expect.poll(found).toMatch(/^\d{6}$/)
      return found()!
    }
    const forgetLimits = () => {
      const db = new DatabaseSync(join(folder, 'progress.db'), { timeout: 5000 })
      db.exec('DELETE FROM uses')
      db.close()
    }
    const signIn = async (page: Page, email = OWNER) => {
      forgetLimits()
      await page.getByLabel('Your email').fill(email)
      await tap(page, 'Email me a code')
      await expect(page.getByLabel('Your code')).toBeVisible()
      await page.getByLabel('Your code').fill(await code(email))
      await tap(page, 'Sign in')
      await expect(page.getByLabel('Your code')).toBeHidden()
    }
    try {
      const url = await new Promise<string>((ready, fail) => {
        server.stdout.on('data', (d: Buffer) => {
          const found = /http:\S+/.exec(d.toString())
          if (found) ready(found[0])
        })
        server.once('exit', (code) => fail(new Error(`The server stopped with code ${code}`)))
      })
      await use({ url, code, forgetLimits, signIn })
    } finally {
      server.kill()
      rmSync(folder, { recursive: true, force: true })
    }
  },
  baseURL: async ({ site }, use) => use(site.url),
  page: async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await use(page)
    expect(errors, 'errors on the page').toEqual([])
  },
  /** Not signed in, on a phone, with no Finnish voice. */
  guest: async ({ page }, use) => {
    await page.addInitScript(noVoices)
    await use(page)
  },
  /** Signed in as the owner, on a phone, with no Finnish voice. */
  learner: async ({ page, site }, use) => {
    await page.addInitScript(noVoices)
    const headers = { origin: site.url }
    const asked = { email: OWNER, type: 'sign-in' }
    await page.request.post('/api/auth/email-otp/send-verification-otp', { data: asked, headers })
    const entered = { email: OWNER, otp: await site.code(OWNER) }
    expect((await page.request.post('/api/auth/sign-in/email-otp', { data: entered, headers })).ok()).toBe(true)
    await page.goto('/chapters/cafe')
    await use(page)
  },
})

export const tap = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
/** Opens a step from the chapter page. */
export const step = (page: Page, name: RegExp) => page.getByRole('link', { name }).click()
/** Finishes a step and moves on. */
export const onward = (page: Page, name: string) => page.getByRole('link', { name, exact: true }).click()
export const right = (page: Page) => expect(page.getByText('Oikein! Correct.')).toBeVisible()

export async function answer(page: Page, text: string) {
  await page.getByRole('textbox').fill(text)
  await tap(page, 'Check')
}
export async function build(page: Page, ...tiles: string[]) {
  for (const t of tiles) await tap(page, t)
  await tap(page, 'Check')
}
export async function say(page: Page, text: string) {
  await page.getByRole('textbox').fill(text)
  await tap(page, 'Say it')
}
const next = async (page: Page, times = 1) => {
  for (let k = 0; k < times; k++) await tap(page, 'Next')
}

/** Phrases, cards 1 to 8. "pulla" is missed on purpose, so it needs review. */
export async function firstPhrases(page: Page) {
  await next(page, 4)
  await answer(page, 'KAHVI ')
  await right(page)
  await next(page)
  await tap(page, "I don't remember")
  await expect(page.getByText('pulla', { exact: true })).toBeVisible()
  await next(page)
  await answer(page, 'kiitos')
  await right(page)
  await next(page)
  await build(page, 'saisinko', 'kahvin')
  await right(page)
  await next(page)
}
/** Phrases, from card 9 to the end. */
export async function otherPhrases(page: Page) {
  await next(page, 4)
  await tap(page, 'What would you like?')
  await right(page)
  await next(page)
  await tap(page, 'Here you are!')
  await expect(page.getByText('It means: Anything else?')).toBeVisible()
  await next(page)
  await tap(page, 'By card or in cash?')
  await next(page)
  await tap(page, 'Here you are!')
  await next(page, 6)
  for (const w of ['tee', 'yks', 'kaksi', 'korvapuusti']) {
    await answer(page, w)
    await right(page)
    await next(page)
  }
  await build(page, 'kaksi', 'kahvia', 'kiitos')
  await right(page)
  await next(page, 4)
  await build(page, 'ei', 'muuta', 'kiitos')
  await next(page)
  await build(page, 'paljonko', 'se', 'maksaa')
  await next(page)
  await build(page, 'kortilla', 'kiitos')
  await right(page)
  await next(page)
}
export async function playPhrases(page: Page) {
  await firstPhrases(page)
  await otherPhrases(page)
}

const means: Record<string, string> = {
  'Could I have a coffee?': 'Saisinko kahvin?',
  'Anything else?': 'Tuleeko muuta?',
  'Nothing else, thanks.': 'Ei muuta, kiitos.',
  'Two coffees, please.': 'Kaksi kahvia, kiitos.',
  'By card or in cash?': 'Kortilla vai käteisellä?',
  'By card, please.': 'Kortilla, kiitos.',
  'How much is it?': 'Paljonko se maksaa?',
  'What would you like?': 'Mitä saisi olla?',
}
/** One quick round, without a mistake. */
export async function quickRound(page: Page) {
  for (let k = 0; k < 8; k++) await tap(page, means[await page.locator('h1').innerText()]!)
}
/** From a lesson of the café to Settings without reloading, so what waits to be saved stays. */
export async function toSettings(page: Page) {
  await page.getByRole('link', { name: 'Close and go back to At the café' }).click()
  await page.getByRole('link', { name: 'Today' }).click()
  await page.getByRole('main').getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
}
