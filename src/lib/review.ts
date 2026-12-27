import { createEmptyCard, fsrs, Rating, type Card, type Grade } from 'ts-fsrs'
import type { Result } from './answer.ts'

export type { Card }
const scheduler = fsrs()
const ratings: Record<Result, Grade> = { correct: Rating.Good, almost: Rating.Hard, wrong: Rating.Again }

export const grade = (card: Card | undefined, result: Result, now: Date): Card =>
  scheduler.next(card ?? createEmptyCard(now), now, ratings[result]).card

export const dueIds = (cards: Record<string, Card>, now: Date): string[] =>
  Object.keys(cards)
    .filter((id) => cards[id]!.due <= now)
    .sort((a, b) => +cards[a]!.due - +cards[b]!.due)

export function reviveCard(
  json: Omit<Card, 'due' | 'last_review'> & { due: string | Date; last_review?: string | Date },
): Card {
  const card = { ...json, due: new Date(json.due) } as Card
  if (json.last_review) card.last_review = new Date(json.last_review)
  return card
}
