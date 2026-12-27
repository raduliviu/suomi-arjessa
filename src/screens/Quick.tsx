import { useState } from 'react'
import type { Chapter, Word } from '../../content/types.ts'
import { StepFrame } from '../components/StepFrame.tsx'
import shared from './bits.module.css'
import { NextStep } from './bits.tsx'
import css from './Quick.module.css'

const shuffle = <T,>(xs: T[]) =>
  xs
    .map((x) => [Math.random(), x] as const)
    .sort((a, b) => a[0] - b[0])
    .map(([, x]) => x)
const deal = (words: Word[]) =>
  shuffle(words).map((w) => ({ w, options: shuffle([w, ...shuffle(words.filter((x) => x !== w)).slice(0, 2)]) }))
const secs = (ms: number) => `${Math.round(ms / 1000)} s`

export function Quick({ chapter }: { chapter: Chapter }) {
  const words = chapter.quick.map((id) => chapter.words.find((w) => w.id === id)!)
  const [cards, setCards] = useState(() => deal(words))
  const [i, setI] = useState(-1)
  const [began, setBegan] = useState(0)
  const [times, setTimes] = useState<number[]>([])
  const [slip, setSlip] = useState<Word>()
  const go = () => {
    setCards(deal(words))
    setSlip(undefined)
    setBegan(performance.now())
    setI(0)
  }
  const card = cards[i]

  if (!card)
    return (
      <StepFrame
        chapter={chapter}
        title="Quick round"
        intro={
          times.length === 0
            ? `${words.length} phrases you already know. Do it once calmly, then again a little faster. The point is to stop translating in your head.`
            : 'Same phrases, new order.'
        }
      >
        {times.length > 0 && (
          <ol className={css.times}>
            {times.map((t, k) => (
              <li key={k}>
                <span>Round {k + 1}</span>
                <b>{secs(t)}</b>
              </li>
            ))}
          </ol>
        )}
        <button className={times.length < 2 ? 'primary wide' : 'wide'} onClick={go}>
          {times.length ? 'Go again' : 'Start'}
        </button>
        {times.length > 0 && <NextStep chapter={chapter} from="quick" />}
      </StepFrame>
    )
  return (
    <StepFrame chapter={chapter} title={card.w.en} progress={{ at: i + 1, of: cards.length }}>
      <div className={shared.options} lang="fi">
        {card.options.map((o) => (
          <button
            key={o.id}
            disabled={slip?.id === o.id}
            className={slip?.id === o.id ? shared.wrong : ''}
            onClick={() => {
              if (o !== card.w) return setSlip(o)
              setSlip(undefined)
              if (i + 1 === cards.length) setTimes([...times, performance.now() - began])
              setI(i + 1 === cards.length ? -1 : i + 1)
            }}
          >
            {o.fi}
          </button>
        ))}
      </div>
      {slip && <p role="status">That one means "{slip.en}". Try another.</p>}
    </StepFrame>
  )
}
