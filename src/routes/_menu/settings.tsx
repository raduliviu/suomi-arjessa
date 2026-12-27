import { createFileRoute } from '@tanstack/react-router'
import { titled } from '../../lib/title.ts'
import { Settings } from '../../screens/Settings.tsx'

export const Route = createFileRoute('/_menu/settings')({
  head: () => titled('Settings'),
  component: Settings,
})
