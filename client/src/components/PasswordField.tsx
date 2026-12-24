import { useId, useState } from 'react'
import './PasswordField.css'

interface PasswordFieldProps {
  placeholder: string
  /** "current-password" on log-in, "new-password" on sign-up, so password managers fill or suggest. */
  autoComplete: 'current-password' | 'new-password'
  minLength?: number
  hint?: string
}

// A password input with a Show/Hide button, as in the mockups.
export function PasswordField({ placeholder, autoComplete, minLength, hint }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  // useId gives a unique id for linking the label and hint, even if this is used twice.
  const id = useId()
  const hintId = `${id}-hint`

  return (
    <div className="auth-field">
      <label htmlFor={id}>Password</label>
      <div className="password-input">
        <input
          id={id}
          name="password"
          type={visible ? 'text' : 'password'}
          placeholder={placeholder}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={128}
          required
          aria-describedby={hint ? hintId : undefined}
        />
        {/* type="button" so clicking it doesn't submit the form. */}
        <button type="button" onClick={() => setVisible((shown) => !shown)} aria-label={visible ? 'Hide password' : 'Show password'}>
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint && (
        <p className="auth-hint" id={hintId}>
          {hint}
        </p>
      )}
    </div>
  )
}
