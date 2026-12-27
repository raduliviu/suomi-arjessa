import { createFileRoute } from '@tanstack/react-router'
import { titled } from '../../lib/title.ts'

export const Route = createFileRoute('/_menu/today')({
  head: () => titled('Today'),
  component: () => (
    <div className="page">
      <h1>Today</h1>
    </div>
  ),
})
