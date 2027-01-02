import { createFileRoute } from '@tanstack/react-router'
import { titled } from '../../lib/title.ts'
import { Grammar } from '../../screens/Grammar.tsx'

export const Route = createFileRoute('/_menu/grammar/')({
  head: () => titled('Grammar'),
  component: Grammar,
})
