import { useState } from 'react'
import { cafe } from '../../content/cafe.ts'
import { useApp } from '../lib/context.ts'
import { Ending, FlagButton, Listen, Top } from './bits.tsx'

const numbers = ['yksi', 'kaksi', 'kolme', 'neljä', 'viisi']

export function Grammar() {
  const { setStep, go } = useApp()
  const [n, setN] = useState(1)
  const [i, setI] = useState(0)
  const item = cafe.counting[i]!
  const ending = n > 1 ? item.ending : ''
  const phrase = `${numbers[n - 1]} ${item.base}${ending}`
  return <div className="page">
    <Top title="One coffee, two coffees"><p>English adds an s. Finnish adds a different ending after any number above one. Change the order and watch it.</p></Top>
    <div className="order">
      <p className="big" aria-live="polite"><span lang="fi">{numbers[n - 1]}</span> <Ending base={item.base} ending={ending} /></p>
      <div className="row">
        <button onClick={() => setN(n - 1)} disabled={n === 1} aria-label="One fewer">−</button><output>{n}</output>
        <button onClick={() => setN(n + 1)} disabled={n === 5} aria-label="One more">+</button><Listen text={phrase} />
      </div>
      <div className="row chips">{cafe.counting.map((c, k) => <button key={c.base} aria-pressed={k === i} onClick={() => setI(k)}>{c.en}</button>)}</div>
      <FlagButton key={phrase} text={phrase} />
    </div>
    <section><h2>Which ending?</h2><ul className="rules">
      <li><b>One vowel at the end:</b> add -a or -ä. <Ending base="kahvi" ending="a" />, <Ending base="pulla" ending="a" /></li>
      <li><b>Two vowels at the end:</b> add -ta or -tä. <Ending base="tee" ending="tä" /></li>
      <li><b>a or ä?</b> Words with a, o or u in them take a. The rest take ä.</li>
    </ul><p className="quiet">This form is called the partitive. You'll meet it again when you go food shopping.</p></section>
    <button className="primary wide" onClick={() => { setStep('grammar', { done: true, position: 0 }); go('practice') }}>Next: practice</button>
  </div>
}
