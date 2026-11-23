import { Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { BASE_URL } from '#/lib/api'
import { useAuth } from '@/context/AuthContext'
import { validateEmail, validatePassword, validateName } from '#/lib/utils'

type AuthMode = 'login' | 'signup'

type AuthFlipCardProps = {
  initialMode: AuthMode
}

type AuthErrors = {
  name: string
  email: string
  password: string
}

export default function AuthFlipCard({ initialMode }: AuthFlipCardProps) {
  const [isFlipped, setIsFlipped] = useState(initialMode === 'signup')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<AuthErrors>({
    name: '',
    email: '',
    password: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { login, user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      navigate({ to: '/' })
    }
  }, [navigate, user])

  async function handleLoginSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = {
      name: '',
      email: validateEmail(email),
      password: '',
    }

    setErrors(nextErrors)

    if (nextErrors.email) {
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: email,
          password,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        login(data.token, data.user)
        navigate({ to: '/' })
        return
      }

      window.alert(data.error || 'It did not work.')
    } catch {
      window.alert('The connection is dead.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleSignupSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
    }

    setErrors(nextErrors)

    if (nextErrors.name || nextErrors.email || nextErrors.password) {
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch(`${BASE_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: name,
          email,
          password,
        }),
      })

      const data = await response.json()

      if (response.ok) {
        login(data.token, data.user)
        navigate({ to: '/' })
        return
      }

      window.alert(data.error || 'Could not create your account.')
    } catch {
      window.alert('The connection is dead.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="min-h-[calc(100vh-80px)] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-5xl items-center justify-center">
        <div className="wrapper w-full max-w-[360px] sm:max-w-[460px]">
          <style>{`
            .wrapper {
              --input-focus: var(--cg-accent);
              --font-color: var(--sea-ink);
              --font-color-sub: var(--sea-ink-soft);
              --bg-color: rgba(255, 255, 255, 0.98);
              --bg-color-alt: var(--chip-bg);
              --main-color: var(--sea-ink);
            }

            .tab-shell {
              position: relative;
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 12px;
            }

            .tab-button {
              min-width: 124px;
              min-height: 42px;
              border-radius: 12px;
              border: 2px solid var(--sea-ink);
              background-color: rgba(255, 255, 255, 0.96);
              color: var(--sea-ink);
              box-shadow: 4px 4px 0 var(--sea-ink);
              font-weight: 700;
              transition:
                transform 0.15s ease,
                box-shadow 0.15s ease,
                background-color 0.15s ease,
                color 0.15s ease;
            }

            .tab-button:hover {
              background-color: rgba(248, 250, 252, 0.98);
              transform: translate(1px, 1px);
              box-shadow: 3px 3px 0 var(--sea-ink);
            }

            .tab-button:active {
              transform: translate(3px, 3px);
              box-shadow: 0 0 0 var(--sea-ink);
            }

            .tab-button[data-active='true'] {
              background-color: var(--sea-ink);
              color: white;
            }

            .tab-button[data-active='true']:hover {
              background-color: var(--cg-accent);
              border-color: var(--cg-accent);
            }

            .flip-card {
              width: 100%;
              perspective: 1000px;
            }

            .flip-card__inner {
              width: 100%;
              min-height: 420px;
              position: relative;
              text-align: center;
              transition: transform 0.8s;
              transform-style: preserve-3d;
              transform: ${isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)'};
            }

            .flip-card__front,
            .flip-card__back {
              padding: 28px;
              position: absolute;
              inset: 0;
              display: flex;
              flex-direction: column;
              justify-content: center;
              backface-visibility: hidden;
              background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(250, 250, 249, 0.96));
              gap: 16px;
              border-radius: 18px;
              border: 1px solid color-mix(in oklab, var(--line) 90%, white 10%);
              box-shadow: 0 12px 28px rgba(15, 23, 42, 0.07);
            }

            .flip-card__front::before,
            .flip-card__back::before {
              content: '';
              position: absolute;
              inset: 0 0 auto 0;
              height: 2px;
              background: var(--sea-ink);
              border-top-left-radius: 18px;
              border-top-right-radius: 18px;
            }

            .flip-card__back {
              transform: rotateY(180deg);
            }

            .title {
              margin: 4px 0 6px;
              font-size: clamp(1.55rem, 2.1vw, 1.9rem);
              font-weight: 700;
              text-align: center;
              color: var(--main-color);
            }

            .subtitle {
              margin: 0;
              color: var(--sea-ink-soft);
              font-size: 0.95rem;
            }

            .flip-card__form {
              display: flex;
              flex-direction: column;
              align-items: center;
              gap: 12px;
            }

            .flip-card__input {
              width: 100%;
              min-height: 44px;
              border-radius: 10px;
              border: 1px solid color-mix(in oklab, var(--line) 92%, white 8%);
              background-color: var(--bg-color);
              box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
              font-size: 15px;
              font-weight: 500;
              color: var(--font-color);
              padding: 10px 14px;
              outline: none;
            }

            .flip-card__input::placeholder {
              color: var(--font-color-sub);
              opacity: 0.8;
            }

            .flip-card__input:focus {
              border-color: var(--input-focus);
              box-shadow: 0 0 0 3px color-mix(in oklab, var(--input-focus) 16%, transparent);
            }

            .flip-card__btn {
              margin-top: 4px;
              width: min(180px, 100%);
              min-height: 44px;
              border-radius: 10px;
              border: 2px solid var(--sea-ink);
              background-color: var(--sea-ink);
              font-size: 17px;
              font-weight: 700;
              color: white;
              cursor: pointer;
              transition:
                transform 0.15s ease,
                box-shadow 0.15s ease,
                background-color 0.15s ease,
                border-color 0.15s ease;
              box-shadow: 4px 4px 0 var(--sea-ink);
            }

            .flip-card__btn:active {
              box-shadow: 0 0 0 var(--sea-ink);
              transform: translate(3px, 3px);
            }

            .flip-card__btn:hover {
              background-color: var(--cg-accent);
              border-color: var(--cg-accent);
            }

            @media (max-width: 640px) {
              .flip-card__inner {
                min-height: 460px;
              }

              .flip-card__front,
              .flip-card__back {
                padding: 20px;
              }
            }
          `}</style>

          <div className="tab-shell mb-5 sm:mb-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="tab-button"
                data-active={!isFlipped}
                onClick={() => setIsFlipped(false)}
              >
                Log in
              </button>
              <button
                type="button"
                className="tab-button"
                data-active={isFlipped}
                onClick={() => setIsFlipped(true)}
              >
                Sign up
              </button>
            </div>
          </div>

          <div className="flip-card">
            <div className="flip-card__inner">
              <section className="flip-card__front">
                <div>
                  <div className="title">Log in</div>
                  <p className="subtitle">Access your Common Ground account.</p>
                </div>
                <form
                  onSubmit={handleLoginSubmit}
                  className="flip-card__form"
                  noValidate
                >
                  <input
                    className="flip-card__input"
                    name="email"
                    placeholder="Email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                  />
                  {errors.email && (
                    <p className="-mt-2 text-sm font-medium text-red-700">
                      {errors.email}
                    </p>
                  )}
                  <input
                    className="flip-card__input"
                    name="password"
                    placeholder="Password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                  />
                  {errors.password && (
                    <p className="-mt-2 text-sm font-medium text-red-700">
                      {errors.password}
                    </p>
                  )}
                  <button
                    className="flip-card__btn"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Working...' : "Let's go!"}
                  </button>
                  <p className="text-sm text-[var(--sea-ink-soft)]">
                    Need an account?{' '}
                    <Link
                      to="/signup"
                      className="font-semibold text-[var(--sea-ink)] underline-offset-4 hover:underline"
                      onClick={() => setIsFlipped(true)}
                    >
                      Sign up
                    </Link>
                  </p>
                </form>
              </section>

              <section className="flip-card__back">
                <div>
                  <div className="title">Sign up</div>
                  <p className="subtitle">
                    Join Common Ground and add your voice.
                  </p>
                </div>
                <form
                  onSubmit={handleSignupSubmit}
                  className="flip-card__form"
                  noValidate
                >
                  <input
                    className="flip-card__input"
                    name="name"
                    placeholder="Name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name"
                  />
                  {errors.name && (
                    <p className="-mt-2 text-sm font-medium text-red-700">
                      {errors.name}
                    </p>
                  )}
                  <input
                    className="flip-card__input"
                    name="email"
                    placeholder="Email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                  />
                  {errors.email && (
                    <p className="-mt-2 text-sm font-medium text-red-700">
                      {errors.email}
                    </p>
                  )}
                  <input
                    className="flip-card__input"
                    name="password"
                    placeholder="Password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                  />
                  {errors.password && (
                    <p className="-mt-2 text-sm font-medium text-red-700">
                      {errors.password}
                    </p>
                  )}
                  <button
                    className="flip-card__btn"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Working...' : 'Confirm!'}
                  </button>
                  <p className="text-sm text-[var(--sea-ink-soft)]">
                    Already have an account?{' '}
                    <Link
                      to="/login"
                      className="font-semibold text-[var(--sea-ink)] underline-offset-4 hover:underline"
                      onClick={() => setIsFlipped(false)}
                    >
                      Log in
                    </Link>
                  </p>
                </form>
              </section>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
