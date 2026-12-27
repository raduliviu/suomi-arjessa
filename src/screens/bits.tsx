import { useState } from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { STEP_IDS, type StepId } from '../../content/steps.ts'
import type { Chapter, Choice } from '../../content/types.ts'
import { Feedback } from '../components/Feedback.tsx'
import field from '../components/Field.module.css'
import { useProgress } from '../lib/progress-context.ts'
import { preview } from '../lib/preview.ts'
import { sendReport } from '../lib/reports.ts'
import css from './bits.module.css'
import { chooseVoice, speak, useFinnishVoice, useVoices } from '../lib/speech.ts'

/** `hidden` keeps the word out of the label, so it isn't given away. */
export function Listen({ text, label = 'Listen', hidden }: { text: string; label?: string; hidden?: boolean }) {
  if (!useFinnishVoice()) return null
  return (
    <button className={css.listen} onClick={() => speak(text)} aria-label={hidden ? label : `${label}: ${text}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
        <path
          d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </button>
  )
}

/** Only shown when there's a choice. Picking a voice plays a sample. */
export function VoiceMenu() {
  const { names, current } = useVoices()
  if (names.length < 2) return null
  const sample = 'Hei! Kaksi kahvia, kiitos.'
  return (
    <div className={css.voice}>
      <label htmlFor="voice">Voice</label>
      <select
        id="voice"
        value={current}
        onChange={(e) => {
          chooseVoice(e.target.value)
          speak(sample)
        }}
      >
        {names.map((n) => (
          <option key={n} value={n}>
            {n.replace(/ \(.*\)$/, '')}
          </option>
        ))}
      </select>
      <Listen text={sample} label="Hear this voice" />
    </div>
  )
}

/** Finishes a step and opens the one after it. */
export function NextStep({ chapter, from }: { chapter: Chapter; from: StepId }) {
  const { state, setStep } = useProgress()
  const next = STEP_IDS[STEP_IDS.indexOf(from) + 1]!
  return (
    <Link
      to="/chapters/$chapterId/$stepId"
      params={{ chapterId: chapter.id, stepId: next }}
      className="button primary wide"
      onClick={() => {
        if (!state.steps[chapter.id]?.[from]?.done) setStep(chapter.id, from, { done: true, position: 0 })
      }}
    >
      Next: {chapter.steps[next].name.toLowerCase()}
    </Link>
  )
}

/** One question with buttons. `onPick` runs once, with whether it was right. */
export function Choose({
  c,
  lang,
  verdict,
  onPick,
}: {
  c: Choice
  lang?: string
  /** Says whether the answer was right. For questions whose page doesn't. */
  verdict?: boolean
  onPick: (right: boolean) => void
}) {
  const [given, setGiven] = useState<string>()
  return (
    <div>
      {c.question && <h2>{c.question}</h2>}
      <div className={css.options}>
        {c.options.map((o) => (
          <button
            key={o}
            lang={lang}
            disabled={!!given}
            className={given && o === c.answer ? css.right : o === given ? css.wrong : ''}
            onClick={() => {
              setGiven(o)
              onPick(o === c.answer)
            }}
          >
            {o}
          </button>
        ))}
      </div>
      {verdict && (
        <div aria-live="polite">
          {given && (
            <Feedback
              tone={given === c.answer ? 'good' : 'bad'}
              title={given === c.answer ? 'Oikein! Correct.' : `Not quite. It's: ${c.answer}`}
            />
          )}
        </div>
      )}
    </div>
  )
}

/** Finnish with its added ending marked. */
export const Ending = ({ base, ending }: { base: string; ending: string }) => (
  <span lang="fi">
    {base}
    <mark>{ending}</mark>
  </span>
)

export function FlagButton({ text }: { text: string }) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  // The preview has no server to send it to.
  if (preview) return null
  if (sent)
    return (
      <p className="quiet" role="status">
        Sent. Thank you.
      </p>
    )
  if (!open)
    return (
      <button className="link" onClick={() => setOpen(true)}>
        This looks wrong
      </button>
    )
  return (
    <form
      className={field.field}
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setFailed(false)
        const worked = await sendReport({ text, note: note.trim(), page: pathname })
        setBusy(false)
        if (worked) setSent(true)
        else setFailed(true)
      }}
    >
      <label htmlFor="flag-note">What looks wrong with "{text}"? You can leave this empty.</label>
      <input id="flag-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} autoFocus />
      <p className="quiet">This is sent to the person who runs the site.</p>
      {failed && (
        <p role="alert" className="error">
          That couldn't be sent. Try again.
        </p>
      )}
      <button className="primary" disabled={busy}>
        Send
      </button>{' '}
      <button type="button" className="link" onClick={() => setOpen(false)}>
        Cancel
      </button>
    </form>
  )
}

export function TypeBox({
  onAnswer,
  label,
  button = 'Check',
}: {
  onAnswer: (v: string) => void
  label: string
  button?: string
}) {
  const [v, setV] = useState('')
  return (
    <form
      className={field.field}
      onSubmit={(e) => {
        e.preventDefault()
        if (v.trim()) onAnswer(v)
      }}
    >
      <label htmlFor="answer">{label}</label>
      <input
        id="answer"
        lang="fi"
        value={v}
        onChange={(e) => setV(e.target.value)}
        autoFocus
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
      />
      <div className={field.keys}>
        {['ä', 'ö'].map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setV(v + k)
              document.getElementById('answer')?.focus()
            }}
          >
            {k}
          </button>
        ))}
        <button className="primary" disabled={!v.trim()}>
          {button}
        </button>
      </div>
    </form>
  )
}
