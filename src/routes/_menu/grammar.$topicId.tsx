import { createFileRoute, notFound } from '@tanstack/react-router'
import { findTopic } from '../../../content/chapters.ts'
import { titled } from '../../lib/title.ts'
import { Topic } from '../../screens/Grammar.tsx'

export const Route = createFileRoute('/_menu/grammar/$topicId')({
  loader: ({ params }) => {
    const found = findTopic(params.topicId)
    if (!found) throw notFound()
    return found
  },
  head: ({ loaderData }) => (loaderData ? titled(loaderData.topic.title, 'Grammar') : titled('Not found')),
  component: Page,
})

function Page() {
  const { topic, chapter } = Route.useLoaderData()
  return <Topic key={topic.id} topic={topic} chapter={chapter} />
}
