import { cafe } from '../../content/cafe.ts'
import { useApp } from '../lib/context.ts'
import { useFinnishVoice } from '../lib/speech.ts'
import { FlagButton, Listen, Top, VoiceMenu } from './bits.tsx'

export function Words() {
  const { setStep, go } = useApp()
  const voice = useFinnishVoice()
  const groups = [...new Set(cafe.words.map((w) => w.group))]
  return <div className="page">
    <Top title="Words"><p>Say each one aloud. Finnish is said almost exactly as it's written, with the weight on the first syllable.</p></Top>
    <VoiceMenu />
    {!voice && <p className="tip">This device has no Finnish voice, so there's no sound yet. Recorded audio comes in the next version.</p>}
    {groups.map((g) => <section key={g}><h2>{g}</h2><ul className="words">
      {cafe.words.filter((w) => w.group === g).map((w) => <li key={w.id}>
        <div><b lang="fi">{w.fi}</b><span>{w.en}</span>
          {w.spoken && <small>You'll hear: <i lang="fi">{w.spoken}</i></small>}
          {w.note && <small>{w.note}</small>}
          <FlagButton text={w.fi} /></div>
        <Listen text={w.fi} />
      </li>)}</ul></section>)}
    <button className="primary wide" onClick={() => { setStep('words', { done: true, position: 0 }); go('grammar') }}>Next: one coffee, two coffees</button>
  </div>
}
