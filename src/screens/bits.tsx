import { useState, type ReactNode } from 'react'
import { useApp } from '../lib/context.ts'
import { chooseVoice, speak, useFinnishVoice, useVoices } from '../lib/speech.ts'

export function Top({ title, children }: { title: string; children?: ReactNode }) {
  const { go } = useApp()
  return <header className="top"><button className="back" onClick={() => go('home')}>← Café</button><h1>{title}</h1>{children}</header>
}

export function Listen({ text, label = 'Listen' }: { text: string; label?: string }) {
  if (!useFinnishVoice()) return null
  return <button className="listen" onClick={() => speak(text)} aria-label={`${label}: ${text}`}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
  </button>
}

/** Only shown when there's a choice. Picking a voice plays a sample. */
export function VoiceMenu() {
  const { names, current } = useVoices()
  if (names.length < 2) return null
  const sample = 'Hei! Kaksi kahvia, kiitos.'
  return <div className="voice">
    <label htmlFor="voice">Voice</label>
    <select id="voice" value={current} onChange={(e) => { chooseVoice(e.target.value); speak(sample) }}>
      {names.map((n) => <option key={n} value={n}>{n.replace(/ \(.*\)$/, '')}</option>)}
    </select>
    <Listen text={sample} label="Hear this voice" />
  </div>
}

/** Finnish with its added ending marked. */
export const Ending = ({ base, ending }: { base: string; ending: string }) => <span lang="fi">{base}<mark>{ending}</mark></span>

export function FlagButton({ text }: { text: string }) {
  const { flag } = useApp()
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [sent, setSent] = useState(false)
  if (sent) return <p className="quiet" role="status">Saved to your list to check.</p>
  if (!open) return <button className="link" onClick={() => setOpen(true)}>This looks wrong</button>
  return <form className="flagform" onSubmit={(e) => { e.preventDefault(); flag(text, note.trim()); setSent(true) }}>
    <label htmlFor="flag-note">What looks wrong with "{text}"? You can leave this empty.</label>
    <input id="flag-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} autoFocus />
    <button className="primary">Save</button> <button type="button" className="link" onClick={() => setOpen(false)}>Cancel</button>
  </form>
}

export function TypeBox({ onAnswer, label }: { onAnswer(v: string): void; label: string }) {
  const [v, setV] = useState('')
  return <form className="typebox" onSubmit={(e) => { e.preventDefault(); if (v.trim()) onAnswer(v) }}>
    <label htmlFor="answer">{label}</label>
    <input id="answer" lang="fi" value={v} onChange={(e) => setV(e.target.value)} autoFocus autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
    <div className="keys">{['ä', 'ö'].map((k) => <button key={k} type="button" onClick={() => { setV(v + k); document.getElementById('answer')?.focus() }}>{k}</button>)}
      <button className="primary" disabled={!v.trim()}>Check</button></div>
  </form>
}
