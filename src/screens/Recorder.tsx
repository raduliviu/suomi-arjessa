import { useEffect, useRef, useState } from 'react'
import css from './Recorder.module.css'

/** Records in the browser only. Nothing is uploaded or kept. */
export function Recorder() {
  const [state, setState] = useState<'idle' | 'recording' | 'blocked'>('idle')
  const [url, setUrl] = useState<string>()
  const rec = useRef<MediaRecorder>(null)
  const gone = useRef(false)
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      if (rec.current?.state === 'recording') rec.current.stop()
    }
  }, [])

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const stop = () => stream.getTracks().forEach((t) => t.stop())
      if (gone.current) return stop()
      const r = new MediaRecorder(stream),
        parts: Blob[] = []
      r.ondataavailable = (e) => parts.push(e.data)
      r.onstop = () => {
        stop()
        if (!gone.current) {
          setUrl(URL.createObjectURL(new Blob(parts, { type: r.mimeType })))
          setState('idle')
        }
      }
      rec.current = r
      r.start()
      setState('recording')
    } catch {
      setState('blocked')
    }
  }
  if (state === 'blocked')
    return <p className="tip">The microphone isn't available here. Say it aloud anyway, two or three times.</p>
  return (
    <div className={css.recorder}>
      {state === 'recording' ? (
        <button className={css.recording} onClick={() => rec.current?.stop()}>
          Stop recording
        </button>
      ) : (
        <button onClick={start}>{url ? 'Record again' : 'Record yourself'}</button>
      )}
      {url && state === 'idle' && <audio controls src={url} aria-label="Your recording" />}
    </div>
  )
}
