import { useSyncExternalStore } from 'react'

const synth = typeof speechSynthesis === 'undefined' ? undefined : speechSynthesis
// Kept per browser, because every browser offers different voices.
const KEY = 'finnish-voice'
let chosen: string | null = null
try { chosen = localStorage.getItem(KEY) } catch { /* storage may be blocked */ }

const listeners = new Set<() => void>()
const read = () => (synth?.getVoices() ?? []).filter((v) => /^fi([-_]|$)/i.test(v.lang))
const pick = (voices: SpeechSynthesisVoice[]) => voices.find((v) => v.name === chosen) ?? voices[0]

export interface VoiceInfo { names: string[]; current: string | undefined }
const look = (): VoiceInfo => { const v = read(); return { names: v.map((x) => x.name), current: pick(v)?.name } }
let info = look()
const refresh = () => {
  const next = look()
  if (JSON.stringify(next) === JSON.stringify(info)) return
  info = next
  listeners.forEach((f) => f())
}
// Voices often load a moment after the page.
synth?.addEventListener?.('voiceschanged', refresh)

const subscribe = (f: () => void) => { listeners.add(f); refresh(); return () => { listeners.delete(f) } }
export const useVoices = (): VoiceInfo => useSyncExternalStore(subscribe, () => info)
/** True when this device can read Finnish aloud. */
export const useFinnishVoice = (): boolean => useVoices().names.length > 0

export function chooseVoice(name: string) {
  chosen = name
  try { localStorage.setItem(KEY, name) } catch { /* lasts until the page closes */ }
  refresh()
}

export function speak(text: string) {
  const voice = pick(read())
  if (!synth || !voice) return
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.voice = voice
  u.lang = voice.lang
  u.rate = 0.85
  synth.speak(u)
}
