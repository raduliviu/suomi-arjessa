import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { createApp } from './app.ts'
import { openDb } from './db.ts'

const passcode = process.env.APP_PASSCODE
if (!passcode || passcode.length < 8) {
  console.error('Set APP_PASSCODE to at least 8 characters before starting.')
  process.exit(1)
}
const port = Number(process.env.PORT ?? 8787)
const app = createApp({
  db: openDb(process.env.DB_PATH ?? 'data/progress.db'),
  passcode,
  secure: process.env.NODE_ENV === 'production',
})
app.use('*', serveStatic({ root: './dist' }))
serve({ fetch: app.fetch, port }, (info) => console.log(`Ready on http://localhost:${info.port}`))
