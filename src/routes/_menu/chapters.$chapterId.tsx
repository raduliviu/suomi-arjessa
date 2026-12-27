import { createFileRoute, notFound } from '@tanstack/react-router'
import { findChapter } from '../../../content/chapters.ts'
import { titled } from '../../lib/title.ts'
import { ChapterPage } from '../../screens/ChapterPage.tsx'

export const Route = createFileRoute('/_menu/chapters/$chapterId')({
  loader: ({ params }) => {
    const chapter = findChapter(params.chapterId)
    if (!chapter) throw notFound()
    return { chapter }
  },
  head: ({ loaderData }) => titled(loaderData?.chapter.title ?? 'Not found'),
  component: Page,
})

function Page() {
  return <ChapterPage chapter={Route.useLoaderData().chapter} />
}
