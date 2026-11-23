import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { BASE_URL } from '#/lib/api'
import { validateEmail } from '#/lib/utils'

export const Route = createFileRoute('/passReset')({
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [submitted, setSubmitted] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const error = validateEmail(email)
    setEmailError(error)
    if (error) return

    try {
      const response = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      if (response.ok) {
        setSubmitted(true)
      } else {
        window.alert(data.error || 'Something went wrong.')
      }
    } catch {
      window.alert('The connection is dead.')
    }
  }

  return (
    <main className="min-h-[calc(100vh-80px)] bg-emerald-50/40 px-6 py-16">
      <section className="mx-auto max-w-md rounded-2xl bg-white p-8 shadow-xl">
        {submitted ? (
          <div className="text-center">
            <h1 className="text-2xl font-bold text-neutral-900">
              Check your email
            </h1>
            <p className="mt-3 text-neutral-600">
              If that address is registered, you'll receive a password reset
              link shortly.
            </p>
            <Link
              to="/login"
              className="mt-6 inline-block font-semibold text-emerald-700 hover:underline"
            >
              Back to log in
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-bold text-neutral-900">
                Forgot password
              </h1>
              <p className="mt-2 text-neutral-600">
                Enter your email and we'll send you a reset link.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-neutral-700">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none transition
                    focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  placeholder="you@example.com"
                />
                {emailError && (
                  <p className="mt-2 text-sm text-red-600">{emailError}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white transition hover:bg-emerald-800"
              >
                Send reset link
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-neutral-600">
              Remembered it?{' '}
              <Link to="/login" className="font-semibold text-emerald-700">
                Log in
              </Link>
            </p>
          </>
        )}
      </section>
    </main>
  )
}
