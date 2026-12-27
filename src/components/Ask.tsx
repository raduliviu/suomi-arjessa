import { useEffect, useId, useRef, type ReactNode } from 'react'
import css from './Ask.module.css'

/** Asks before something that can't be undone. The browser returns the focus to where it was. */
export function Ask({
  title,
  children,
  no,
  yes,
  onNo,
  onYes,
}: {
  title: string
  children: ReactNode
  no: string
  yes: string
  onNo: () => void
  onYes: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const box = dialog.current!
    box.showModal()
    return () => box.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className={css.ask}
      aria-labelledby={id}
      // The Escape key means no.
      onCancel={(e) => {
        e.preventDefault()
        dialog.current!.close()
        onNo()
      }}
    >
      <h2 id={id}>{title}</h2>
      <p>{children}</p>
      <div className={css.buttons}>
        <button
          className="primary"
          autoFocus
          onClick={() => {
            dialog.current!.close()
            onNo()
          }}
        >
          {no}
        </button>
        <button
          className={css.yes}
          onClick={() => {
            dialog.current!.close()
            onYes()
          }}
        >
          {yes}
        </button>
      </div>
    </dialog>
  )
}
