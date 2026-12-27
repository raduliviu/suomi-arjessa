import { createFileRoute } from '@tanstack/react-router'
import { titled } from '../../lib/title.ts'
import { Words } from '../../screens/Words.tsx'

export const Route = createFileRoute('/_menu/words')({
  head: () => titled('Words'),
  component: Words,
})
