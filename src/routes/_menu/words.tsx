import { createFileRoute } from '@tanstack/react-router'
import { titled } from '../../lib/title.ts'

export const Route = createFileRoute('/_menu/words')({
  head: () => titled('Words'),
  component: () => (
    <div className="page">
      <h1>Words</h1>
    </div>
  ),
})
