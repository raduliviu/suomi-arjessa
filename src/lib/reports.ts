import { hc } from 'hono/client'
import type { Api } from '../../server/app.ts'

const { api } = hc<Api>('/')

/** Tells the person who runs the site about Finnish that looks wrong. False when it couldn't be sent. */
export async function sendReport(report: { text: string; note: string; page: string }): Promise<boolean> {
  try {
    return (await api.reports.$post({ json: report })).ok
  } catch {
    return false
  }
}
/** For the owner only. */
export async function loadReports() {
  const res = await api.reports.$get()
  if (!res.ok) throw new Error('Could not load the reports')
  return res.json()
}
export async function removeReport(id: string): Promise<boolean> {
  try {
    return (await api.reports[':id'].$delete({ param: { id } })).ok
  } catch {
    return false
  }
}
