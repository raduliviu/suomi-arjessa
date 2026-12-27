import { createFileRoute, Link } from '@tanstack/react-router'
import { titled } from '../../lib/title.ts'

export const Route = createFileRoute('/_menu/path')({
  head: () => titled('Path'),
  component: () => (
    <div className="page">
      <h1>Path</h1>
      <Link to="/chapters/$chapterId" params={{ chapterId: 'cafe' }}>
        At the café
      </Link>
    </div>
  ),
})
