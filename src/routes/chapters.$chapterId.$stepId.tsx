import { createFileRoute, notFound } from '@tanstack/react-router'
import type { ComponentType } from 'react'
import { findChapter } from '../../content/chapters.ts'
import { STEP_IDS, type StepId } from '../../content/steps.ts'
import type { Chapter } from '../../content/types.ts'
import { partsOf } from '../chapters/index.ts'
import { Main } from '../components/Main.tsx'
import { NotFound } from '../components/NotFound.tsx'
import { titled } from '../lib/title.ts'
import { Ear } from '../screens/Ear.tsx'
import { ListenIn } from '../screens/ListenIn.tsx'
import { Mission } from '../screens/Mission.tsx'
import { Pattern } from '../screens/Pattern.tsx'
import { Phrases } from '../screens/Phrases.tsx'
import { Quick } from '../screens/Quick.tsx'

export const Route = createFileRoute('/chapters/$chapterId/$stepId')({
  loader: ({ params }) => {
    const chapter = findChapter(params.chapterId)
    const stepId = STEP_IDS.find((id) => id === params.stepId)
    if (!chapter || !stepId) throw notFound()
    return { chapter, stepId }
  },
  // A new step starts afresh, even though it is the same route.
  remountDeps: ({ params }) => params,
  head: ({ loaderData }) =>
    loaderData
      ? titled(loaderData.chapter.steps[loaderData.stepId].name, loaderData.chapter.title)
      : titled('Not found'),
  notFoundComponent: () => (
    <Main>
      <NotFound />
    </Main>
  ),
  component: Step,
})

const screens: Record<Exclude<StepId, 'roleplay'>, ComponentType<{ chapter: Chapter }>> = {
  listen: ListenIn,
  phrases: Phrases,
  pattern: Pattern,
  ear: Ear,
  quick: Quick,
  mission: Mission,
}

function Step() {
  const { chapter, stepId } = Route.useLoaderData()
  const Screen = stepId === 'roleplay' ? partsOf(chapter.id).RolePlay : screens[stepId]
  return (
    <Main>
      <Screen chapter={chapter} />
    </Main>
  )
}
