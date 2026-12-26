import { useEffect, useState } from 'react'

const synth = typeof speechSynthesis === 'undefined' ? undefined : speechSynthesis
const finnish = () => synth?.getVoices().find((v) => v.lang.toLowerCase().startsWith('fi'))

/** True when this device can read Finnish aloud. Voices often load a moment after the page. */
export function useFinnishVoice(): boolean {
  const [has, setHas] = useState(() => !!finnish())
  useEffect(() => {
    const check = () => setHas(!!finnish())
    check()
    synth?.addEventListener?.('voiceschanged', check)
    return () => synth?.removeEventListener?.('voiceschanged', check)
  }, [])
  return has
}

export function speak(text: string) {
  const voice = finnish()
  if (!synth || !voice) return
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.voice = voice
  u.lang = voice.lang
  u.rate = 0.85
  synth.speak(u)
}
