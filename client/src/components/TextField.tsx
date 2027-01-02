import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import './TextField.css'

type TextFieldProps = {
  label: string
  /** A line under the box, read out with the input (aria-describedby). */
  hint?: string
  /** Something inside the box on the right, such as the password field's Show button. */
  trailing?: ReactNode
  // Every other prop goes straight to the <input> (name, type, placeholder,
  // autoComplete, required…). id is left out because the field makes its own.
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'id'>

// The Figma text field: a label, the box, and an optional hint under it.
// useId links the label and hint to the input, so two fields on one page
// never share an id.
export function TextField({ label, hint, trailing, ...inputProps }: TextFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`

  return (
    <div className="text-field">
      <label htmlFor={id}>{label}</label>
      <div className={trailing ? 'text-field-box has-trailing' : 'text-field-box'}>
        <input id={id} aria-describedby={hint ? hintId : undefined} {...inputProps} />
        {trailing}
      </div>
      {hint && (
        <p className="text-field-hint" id={hintId}>
          {hint}
        </p>
      )}
    </div>
  )
}
