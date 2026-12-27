import { createFileRoute } from '@tanstack/react-router'
import { Main } from '../components/Main.tsx'
import { titled } from '../lib/title.ts'
import { Review } from '../screens/Review.tsx'

export const Route = createFileRoute('/words/review')({
  head: () => titled('Review'),
  component: () => (
    <Main>
      <Review />
    </Main>
  ),
})
