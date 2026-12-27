import { createFileRoute, notFound } from '@tanstack/react-router'
import { loadReports } from '../../lib/reports.ts'
import { titled } from '../../lib/title.ts'
import { Reports } from '../../screens/Reports.tsx'

export const Route = createFileRoute('/_menu/reports')({
  beforeLoad: ({ context }) => {
    if (!context.isOwner) throw notFound()
  },
  loader: loadReports,
  head: () => titled('Finnish to check'),
  component: Reports,
})
