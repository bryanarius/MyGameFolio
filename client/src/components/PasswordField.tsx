import { useState } from 'react'
import { TextField } from './TextField'

interface PasswordFieldProps {
  placeholder: string
  /** "current-password" on log-in, "new-password" on sign-up, so password managers fill or suggest. */
  autoComplete: 'current-password' | 'new-password'
  minLength?: number
  hint?: string
}

// A TextField for the password, with a Show/Hide button inside the box.
export function PasswordField({ placeholder, autoComplete, minLength, hint }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <TextField
      label="Password"
      name="password"
      type={visible ? 'text' : 'password'}
      placeholder={placeholder}
      autoComplete={autoComplete}
      minLength={minLength}
      maxLength={128}
      required
      hint={hint}
      trailing={
        // type="button" so clicking it doesn't submit the form.
        <button
          type="button"
          className="text-field-action"
          onClick={() => setVisible((shown) => !shown)}
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      }
    />
  )
}
