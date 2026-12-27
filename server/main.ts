import { serve } from '@hono/node-server'
import { createApp } from './app.ts'
import { createAuth } from './auth.ts'
import { openDb } from './db.ts'
import { printCode } from './mail.ts'
import { settings, type Settings } from './settings.ts'

const passcode = process.env.APP_PASSCODE
if (!passcode || passcode.length < 8) {
  console.error('Set APP_PASSCODE to at least 8 characters before starting.')
  process.exit(1)
}
let set: Settings
try {
  set = settings(process.env)
} catch (e) {
  console.error((e as Error).message)
  process.exit(1)
}
const db = openDb(set.dbPath)
const auth = createAuth({ db: db.raw, ...set, sendCode: printCode })
const tidy = () => db.tidy(new Date())
tidy()
setInterval(tidy, 24 * 60 * 60 * 1000).unref()

const app = createApp({ db, auth, passcode, secure: set.production, dist: './dist' })
serve({ fetch: app.fetch, port: set.port }, (info) => console.log(`Ready on http://localhost:${info.port}`))
