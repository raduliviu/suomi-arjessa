import { randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

export interface Settings {
  production: boolean
  /** Signs the cookies. Changing it signs everyone out. */
  secret: string
  /** The site's own address. */
  url: string
  ownerEmail?: string
  port: number
  dbPath: string
}

/** Makes a secret once and keeps it beside the database, so a restart doesn't sign you out. */
function keptSecret(dbPath: string): string {
  const made = randomBytes(32).toString('base64url')
  if (dbPath === ':memory:') return made
  const file = join(dirname(dbPath), 'secret')
  mkdirSync(dirname(file), { recursive: true })
  try {
    writeFileSync(file, made, { flag: 'wx', mode: 0o600 })
    return made
  } catch {
    return readFileSync(file, 'utf8')
  }
}

/** Reads the settings. Throws, naming the one that is wrong. */
export function settings(env: NodeJS.ProcessEnv): Settings {
  const production = env.NODE_ENV === 'production'
  const port = Number(env.PORT ?? 8787)
  const dbPath = env.DB_PATH ?? 'data/progress.db'
  const given = env.BETTER_AUTH_SECRET
  if (production || given) {
    if (!given || given.length < 32) throw new Error('Set BETTER_AUTH_SECRET to at least 32 random characters.')
  }
  if (production && !env.BETTER_AUTH_URL?.startsWith('https://'))
    throw new Error("Set BETTER_AUTH_URL to the site's address, starting with https://.")
  // Going public adds one, in mail.ts.
  if (production) throw new Error('No email service is set up yet, so nobody could sign in.')
  return {
    production,
    secret: given ?? keptSecret(dbPath),
    url: env.BETTER_AUTH_URL ?? `http://localhost:${port}`,
    ownerEmail: env.OWNER_EMAIL?.trim().toLowerCase() || undefined,
    port,
    dbPath,
  }
}
