import { useId, type Ref } from 'react'
import field from './Field.module.css'

/** One box for the six digits, so that pasting and the phone's own filling-in work. */
export function CodeField({
  value,
  onChange,
  problem,
  ref,
}: {
  value: string
  onChange: (code: string) => void
  problem?: string
  ref?: Ref<HTMLInputElement>
}) {
  const id = useId()
  return (
    <div className={field.field}>
      <label htmlFor={id}>Your code</label>
      <input
        ref={ref}
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-describedby={problem ? `${id}-problem` : undefined}
        aria-invalid={!!problem}
      />
      {problem && (
        <p id={`${id}-problem`} role="alert" className="error">
          {problem}
        </p>
      )}
    </div>
  )
}
