import { serve } from '@hono/node-server'
import { createApp } from './app.ts'
import { createAuth } from './auth.ts'
import { openDb } from './db.ts'
import { printCode } from './mail.ts'
import { settings, type Settings } from './settings.ts'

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

const app = createApp({ db, auth, ownerEmail: set.ownerEmail, dist: './dist' })
serve({ fetch: app.fetch, port: set.port }, (info) => console.log(`Ready on http://localhost:${info.port}`))
