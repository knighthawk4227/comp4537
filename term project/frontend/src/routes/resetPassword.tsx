import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { BASE_URL } from '#/lib/api'
import { validatePassword } from '#/lib/utils'

export const Route = createFileRoute('/resetPassword')({
  component: ResetPasswordPage,
})

function ResetPasswordPage() {
  const token = new URLSearchParams(window.location.search).get('token') ?? ''
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({ password: '', confirm: '' })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const newErrors = {
      password: validatePassword(password),
      confirm: password !== confirm ? 'Passwords do not match.' : '',
    }
    setErrors(newErrors)
    if (newErrors.password || newErrors.confirm) return

    if (!token) {
      window.alert('Missing reset token. Please use the link from your email.')
      return
    }

    try {
      const response = await fetch(`${BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })

      const data = await response.json()

      if (response.ok) {
        navigate({ to: '/login' })
      } else {
        window.alert(data.error || 'Something went wrong.')
      }
    } catch {
      window.alert('The connection is dead.')
    }
  }

  if (!token) {
    return (
      <main className="min-h-[calc(100vh-80px)] bg-emerald-50/40 px-6 py-16">
        <section className="mx-auto max-w-md rounded-2xl bg-white p-8 shadow-xl text-center">
          <h1 className="text-2xl font-bold text-neutral-900">Invalid link</h1>
          <p className="mt-3 text-neutral-600">
            This reset link is missing a token. Please use the link sent to your
            email.
          </p>
          <Link
            to="/passReset"
            className="mt-6 inline-block font-semibold text-emerald-700 hover:underline"
          >
            Request a new link
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="min-h-[calc(100vh-80px)] bg-emerald-50/40 px-6 py-16">
      <section className="mx-auto max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-neutral-900">
            Reset password
          </h1>
          <p className="mt-2 text-neutral-600">
            Enter your new password below.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-neutral-700">
              New password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none transition
                focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              placeholder="••••••••"
            />
            {errors.password && (
              <p className="mt-2 text-sm text-red-600">{errors.password}</p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-neutral-700">
              Confirm password
            </label>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none transition
                focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              placeholder="••••••••"
            />
            {errors.confirm && (
              <p className="mt-2 text-sm text-red-600">{errors.confirm}</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white transition hover:bg-emerald-800"
          >
            Reset password
          </button>
        </form>
      </section>
    </main>
  )
}
