import { useState } from 'react'
import type { Chapter } from '../../../content/types.ts'
import { Ending, FlagButton, Listen } from '../../screens/bits.tsx'
import css from './PatternPractice.module.css'

const numbers = ['yksi', 'kaksi', 'kolme', 'neljä', 'viisi']

function Counter({ chapter }: { chapter: Chapter }) {
  const [n, setN] = useState(1)
  const [i, setI] = useState(0)
  const item = chapter.counting[i]!
  const ending = n > 1 ? item.ending : ''
  const phrase = `${numbers[n - 1]} ${item.base}${ending}`
  return (
    <div className={css.order}>
      <p className="big" aria-live="polite">
        <span lang="fi">{numbers[n - 1]}</span> <Ending base={item.base} ending={ending} />
      </p>
      <div className="row">
        <button onClick={() => setN(n - 1)} disabled={n === 1} aria-label="One fewer">
          −
        </button>
        <output>{n}</output>
        <button onClick={() => setN(n + 1)} disabled={n === 5} aria-label="One more">
          +
        </button>
        <Listen text={phrase} />
      </div>
      <div className="row chips">
        {chapter.counting.map((c, k) => (
          <button key={c.base} aria-pressed={k === i} onClick={() => setI(k)}>
            {c.en}
          </button>
        ))}
      </div>
      <FlagButton key={phrase} text={phrase} />
    </div>
  )
}

export function PatternPractice({ chapter }: { chapter: Chapter }) {
  return (
    <>
      <p>After any number above one, Finnish adds an ending. Change the order and watch it.</p>
      <Counter chapter={chapter} />
      <section>
        <h2>Which ending?</h2>
        <ul className={css.rules}>
          <li>
            <b>One vowel at the end:</b> add -a or -ä. <Ending base="kahvi" ending="a" />
          </li>
          <li>
            <b>Two vowels at the end:</b> add -ta or -tä. <Ending base="tee" ending="tä" />
          </li>
          <li>
            <b>a or ä?</b> Words with a, o or u in them take a. The rest take ä.
          </li>
        </ul>
      </section>
    </>
  )
}
