import { Link } from '@tanstack/react-router'
import { useEffect, useRef, type ReactNode } from 'react'
import type { Chapter } from '../../content/types.ts'
import { CloseIcon } from './icons.tsx'
import css from './StepFrame.module.css'

/** A lesson page: a way out, how far you are, and the exercise. Without a chapter, the way out leads to Words. */
export function StepFrame({
  chapter,
  title,
  intro,
  progress,
  wide,
  children,
}: {
  chapter?: Chapter
  title: string
  intro?: ReactNode
  /** Counted from 1. */
  progress?: { at: number; of: number }
  /** Uses more of a wide screen. */
  wide?: boolean
  children: ReactNode
}) {
  // When one exercise replaces another, the button that was pressed is gone. Reading goes on from the top.
  const shown = useRef(`${title}${progress?.at}`)
  useEffect(() => {
    const now = `${title}${progress?.at}`
    if (shown.current === now) return
    shown.current = now
    if (document.activeElement === document.body) document.getElementById('main')?.focus({ preventScroll: true })
  }, [title, progress?.at])

  const close = (
    <>
      <CloseIcon />
      <span className="unseen">Close and go back to {chapter ? chapter.title : 'Words'}</span>
    </>
  )
  return (
    <div className={`page ${wide ? css.wide : ''}`}>
      <header className={css.bar}>
        {chapter ? (
          <Link to="/chapters/$chapterId" params={{ chapterId: chapter.id }} className={css.close}>
            {close}
          </Link>
        ) : (
          <Link to="/words" className={css.close}>
            {close}
          </Link>
        )}
        {progress && (
          <>
            <progress value={progress.at - 1} max={progress.of} aria-label={`${progress.at} of ${progress.of}`} />
            <small aria-hidden="true">
              {progress.at} of {progress.of}
            </small>
          </>
        )}
      </header>
      <h1 className={css.title}>{title}</h1>
      {intro && <p>{intro}</p>}
      <div className={css.body}>{children}</div>
    </div>
  )
}
