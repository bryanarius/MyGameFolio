import { Link, Navigate } from 'react-router'
import { logIn } from '../api/auth'
import { useAuth } from '../auth/AuthContext'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordField } from '../components/PasswordField'
import { TextField } from '../components/TextField'
import { textField, useAuthForm } from '../hooks/useAuthForm'
import { usePageTitle } from '../hooks/usePageTitle'

export function LogInPage() {
  usePageTitle('Sign in')
  const { user } = useAuth()
  const { error, submitting, handleSubmit } = useAuthForm((form) =>
    logIn({ email: textField(form, 'email'), password: textField(form, 'password') }),
  )

  // Already logged in, or just logged in: go to the collection. replace means
  // the Back button won't return to this form.
  if (user) return <Navigate to="/collection" replace />

  return (
    <AuthLayout headline="Your collection is right where you left it.">
      <h1>Welcome back</h1>
      <p className="auth-intro">Sign in to get back to your collection.</p>

      <form className="auth-form" onSubmit={handleSubmit}>
        {/* At the top, where it's seen first. role="alert" makes screen readers
            announce it as soon as it appears. */}
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <TextField label="Email address" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
        <PasswordField placeholder="Your password" autoComplete="current-password" />

        <button className="button-primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="auth-switch">
        New to MyGameFolio? <Link to="/signup">Create an account</Link>
      </p>
    </AuthLayout>
  )
}
