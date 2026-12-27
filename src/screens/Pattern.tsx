import { useState } from 'react'
import { cafe } from '../../content/cafe.ts'
import { useApp } from '../lib/context.ts'
import { Choose, Ending, FlagButton, Listen, NextStep, Top } from './bits.tsx'
import { Exercise } from './Exercise.tsx'

const numbers = ['yksi', 'kaksi', 'kolme', 'neljä', 'viisi']

function Counter() {
  const [n, setN] = useState(1)
  const [i, setI] = useState(0)
  const item = cafe.counting[i]!
  const ending = n > 1 ? item.ending : ''
  const phrase = `${numbers[n - 1]} ${item.base}${ending}`
  return (
    <div className="order">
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
        {cafe.counting.map((c, k) => (
          <button key={c.base} aria-pressed={k === i} onClick={() => setI(k)}>
            {c.en}
          </button>
        ))}
      </div>
      <FlagButton key={phrase} text={phrase} />
    </div>
  )
}

export function Pattern() {
  const { state, gradeWord } = useApp()
  const [seen, setSeen] = useState(false)
  const [i, setI] = useState(-1)
  const gap = cafe.gaps[i]
  if (i >= cafe.gaps.length)
    return (
      <div className="page">
        <Top title="That's the pattern" />
        <p>
          You don't need to get it right every time. People will understand <i lang="fi">kaksi kahvi</i>, and the ending
          will settle in as you hear it again and again.
        </p>
        <NextStep from="pattern" />
      </div>
    )
  if (gap)
    return (
      <div className="page">
        <Top title="Try it">
          <progress value={i} max={cafe.gaps.length} aria-label={`${i + 1} of ${cafe.gaps.length}`} />
        </Top>
        <Exercise
          key={gap.id}
          e={gap}
          onNext={() => setI(i + 1)}
          onResult={(r) => {
            if (r !== 'correct' || !state.cards[gap.wordId]) gradeWord(gap.wordId, r)
          }}
        />
      </div>
    )
  return (
    <div className="page">
      <Top title="One coffee, two coffees">
        <p>Look at each pair. What's different?</p>
      </Top>
      <ul className="pairs" lang="fi">
        {cafe.noticing.pairs.map(([a, b]) => (
          <li key={a}>
            <span>{a}</span>
            <b>{b}</b>
          </li>
        ))}
      </ul>
      <Choose c={cafe.noticing.ask} onPick={() => setSeen(true)} />
      {seen && (
        <>
          <p>After any number above one, Finnish adds an ending. Change the order and watch it.</p>
          <Counter />
          <section>
            <h2>Which ending?</h2>
            <ul className="rules">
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
          <button
            className="primary wide"
            onClick={() => {
              setI(0)
              scrollTo(0, 0)
            }}
          >
            Try it yourself
          </button>
        </>
      )}
    </div>
  )
}
