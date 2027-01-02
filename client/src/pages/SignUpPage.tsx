import { Link, Navigate } from 'react-router'
import { signUp } from '../api/auth'
import { useAuth } from '../auth/AuthContext'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordField } from '../components/PasswordField'
import { TextField } from '../components/TextField'
import { textField, useAuthForm } from '../hooks/useAuthForm'
import { usePageTitle } from '../hooks/usePageTitle'

export function SignUpPage() {
  usePageTitle('Create an account')
  const { user } = useAuth()
  const { error, submitting, handleSubmit } = useAuthForm((form) =>
    signUp({
      displayName: textField(form, 'displayName'),
      email: textField(form, 'email'),
      password: textField(form, 'password'),
    }),
  )

  // Signing up also logs you in, so this sends new accounts to the collection.
  if (user) return <Navigate to="/collection" replace />

  return (
    <AuthLayout headline="Every game you play, in one place.">
      <h1>Create your account</h1>
      <p className="auth-intro">It’s free. Add the games you play, rate them, and see your Gaming DNA.</p>

      {/* The browser checks required, type="email" and the lengths before sending,
          and the server checks them all again: anyone can skip the browser's checks. */}
      <form className="auth-form" onSubmit={handleSubmit}>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <TextField
          label="Display name"
          name="displayName"
          placeholder="What should we call you?"
          autoComplete="nickname"
          maxLength={50}
          required
        />
        <TextField
          label="Email address"
          name="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          maxLength={255}
          required
        />
        <PasswordField placeholder="Create a password" autoComplete="new-password" minLength={8} hint="Use at least 8 characters." />

        <button className="button-primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  )
}
