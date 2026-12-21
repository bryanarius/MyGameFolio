import { useState, type FormEvent } from 'react'
import type { User } from '../api/auth'
import { useAuth } from '../auth/AuthContext'

// The submit logic both account pages share: send the form, then either store
// the logged-in user or show the server's error message.
export function useAuthForm(send: (form: FormData) => Promise<User>) {
  const { setUser } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Stops the browser's own form submission, which would reload the page.
    event.preventDefault()
    // The inputs aren't React state: their values are read once, here.
    const form = new FormData(event.currentTarget)
    setError(null)
    setSubmitting(true)
    try {
      // Once a user is set, the page redirects home.
      setUser(await send(form))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Something went wrong. Try again.')
      setSubmitting(false)
    }
  }

  return { error, submitting, handleSubmit }
}

// FormData values can be files as well as text; these forms only have text.
export const textField = (form: FormData, name: string) => String(form.get(name) ?? '')
