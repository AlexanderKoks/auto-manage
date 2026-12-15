import type { FormState } from '@/app/(frontend)/[locale]/actions'

type FieldProps = {
  name: string
  label: string
  state: FormState
  type?: string
  required?: boolean
  textarea?: boolean
  autoComplete?: string
  defaultValue?: string
}

export function Field({ name, label, state, type = 'text', required, textarea, autoComplete, defaultValue }: FieldProps) {
  const err = state.errors?.[name]
  const id = `f-${name}`
  return (
    <div>
      <label htmlFor={id}>
        {label}
        {required ? ' *' : ''}
      </label>
      {textarea ? (
        <textarea id={id} name={name} aria-invalid={!!err} aria-describedby={err ? `${id}-e` : undefined} defaultValue={defaultValue} />
      ) : (
        <input
          id={id}
          name={name}
          type={type}
          required={required}
          autoComplete={autoComplete}
          aria-invalid={!!err}
          aria-describedby={err ? `${id}-e` : undefined}
          defaultValue={defaultValue}
        />
      )}
      {err && (
        <div className="err" id={`${id}-e`}>
          {err}
        </div>
      )}
    </div>
  )
}

/** Invisible field for bots. Real users never fill it. */
export function Honeypot() {
  return (
    <div className="hp" aria-hidden="true">
      <label>
        Company
        <input name="company" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  )
}
