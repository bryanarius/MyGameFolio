import { Link, Navigate } from 'react-router'
import { logIn } from '../api/auth'
import { useAuth } from '../auth/AuthContext'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordField } from '../components/PasswordField'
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
    <AuthLayout
      kicker="Pick up where you left off"
      headline={
        <>
          Every game.
          <br />
          Every memory.
        </>
      }
      blurb="Your collection, your favorites, and the next adventure are all waiting for you."
    >
      <p className="auth-kicker">Welcome back</p>
      <h1>Sign in to your account</h1>
      <p className="auth-intro">Continue tracking your games and discovering new favorites.</p>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="login-email">Email address</label>
          <input id="login-email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
        </div>
        <PasswordField placeholder="Enter your password" autoComplete="current-password" />

        {/* role="alert" makes screen readers announce the message as soon as it appears. */}
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign In'}
        </button>
      </form>

      <p className="auth-switch">
        New to MyGameFolio? <Link to="/signup">Create an account</Link>
      </p>
    </AuthLayout>
  )
}
