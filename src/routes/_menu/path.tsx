import { createFileRoute } from '@tanstack/react-router'
import { titled } from '../../lib/title.ts'
import { Path } from '../../screens/Path.tsx'

export const Route = createFileRoute('/_menu/path')({
  head: () => titled('Path'),
  component: Path,
})
