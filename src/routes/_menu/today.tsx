import { createFileRoute } from '@tanstack/react-router'
import { titled } from '../../lib/title.ts'
import { Today } from '../../screens/Today.tsx'

export const Route = createFileRoute('/_menu/today')({
  head: () => titled('Today'),
  component: Today,
})
