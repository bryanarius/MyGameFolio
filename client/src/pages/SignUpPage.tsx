import { Link, Navigate } from 'react-router'
import { signUp } from '../api/auth'
import { useAuth } from '../auth/AuthContext'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordField } from '../components/PasswordField'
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
    <AuthLayout
      kicker="Welcome to your next adventure"
      headline={
        <>
          Your story
          <br />
          starts here.
        </>
      }
      blurb="Collect the games you love, discover new worlds, and uncover your gaming DNA."
    >
      <p className="auth-kicker">Join MyGameFolio</p>
      <h1>Create your account</h1>
      <p className="auth-intro">Start building a collection that tells your gaming story.</p>

      {/* The browser checks required, type="email" and the lengths before sending,
          and the server checks them all again: anyone can skip the browser's checks. */}
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="signup-name">Display name</label>
          <input id="signup-name" name="displayName" placeholder="What should we call you?" autoComplete="nickname" maxLength={50} required />
        </div>
        <div className="auth-field">
          <label htmlFor="signup-email">Email address</label>
          <input id="signup-email" name="email" type="email" placeholder="you@example.com" autoComplete="email" maxLength={255} required />
        </div>
        <PasswordField placeholder="Create a password" autoComplete="new-password" minLength={8} hint="Use at least 8 characters." />

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <button className="auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create Account'}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign In</Link>
      </p>
    </AuthLayout>
  )
}
