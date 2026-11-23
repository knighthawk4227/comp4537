import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { apiFetch } from '#/lib/api'
import ProfileHeader from '../components/ProfileHeader'
import { useAuth } from '#/context/AuthContext'

export const Route = createFileRoute('/profile')({
  component: UserProfile,
})

function UserProfile() {
  const { user, isLoading, updateUser } = useAuth()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [stats, setStats] = useState<{ commentsMade: number } | null>(null)

  useEffect(() => {
    if (!user) return

    apiFetch<{ commentsMade: number }>('/api/me/stats')
      .then((data) => setStats(data))
      .catch(() => setStats(null))
  }, [user])

  async function handleSave() {
    const updated = await apiFetch<{
      username: string
      bio: string
      id: number
      email: string
      role: string
    }>('/api/me', {
      method: 'PATCH',
      body: JSON.stringify({ username: name, bio }),
    })
    updateUser(updated)
    setEditing(false)
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <p className="text-(--sea-ink-soft) text-lg font-medium">Loading...</p>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4">
        <p className="text-(--sea-ink-soft) text-lg font-medium">
          Login to view profile
        </p>
        <Link to="/login">
          <button className="rounded-xl bg-(--sea-ink) px-6 py-3 text-sm font-bold text-white hover:opacity-90">
            Login
          </button>
        </Link>
      </div>
    )
  }

  return (
    <div className="bg-transparent">
      <ProfileHeader user={{ name: user.username, bio: user.bio }} />

      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
        <div className="mb-6">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--header-bg)] px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--sea-ink-soft)]">
              Comments Made
            </p>
            <p className="mt-1 text-2xl font-bold text-[var(--sea-ink)]">
              {stats ? stats.commentsMade : 0}
            </p>
          </div>
        </div>

        {user.role === 'admin' && (
          <button
            onClick={() => navigate({ to: '/admin' })}
            className="rounded-xl border border-[var(--line)] px-5 py-2 text-sm font-semibold text-[var(--sea-ink-soft)] hover:bg-[var(--link-bg-hover)] hover:text-[var(--sea-ink)] transition"
          >
            Admin Dashboard
          </button>
        )}
        {!editing ? (
          <button
            onClick={() => {
              setName(user.username)
              setBio(user.bio)
              setEditing(true)
            }}
            className="rounded-xl border border-[var(--line)] px-5 py-2 text-sm font-semibold text-[var(--sea-ink-soft)] hover:bg-[var(--link-bg-hover)] hover:text-[var(--sea-ink)] transition"
          >
            Edit Profile
          </button>
        ) : (
          <div className="flex flex-col gap-4 max-w-md">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold text-[var(--sea-ink-soft)]">
                Name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm bg-transparent text-[var(--sea-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--sea-ink)]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold text-[var(--sea-ink-soft)]">
                Bio <span className="font-normal">({bio.length}/200)</span>
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={200}
                rows={3}
                className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm bg-transparent text-[var(--sea-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--sea-ink)] resize-none"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleSave}
                className="rounded-xl bg-[var(--sea-ink)] px-5 py-2 text-sm font-bold text-white hover:opacity-90 transition"
              >
                Save
              </button>
              <button
                onClick={() => setEditing(false)}
                className="rounded-xl border border-[var(--line)] px-5 py-2 text-sm font-semibold text-[var(--sea-ink-soft)] hover:bg-[var(--link-bg-hover)] transition"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
