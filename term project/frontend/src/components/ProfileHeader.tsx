import { MapPin, Calendar } from 'lucide-react'

export default function ProfileHeader({
  user,
}: {
  user: { name: string; bio?: string; joined?: string; location?: string }
}) {
  return (
    <section className="border-b border-[var(--line)] bg-[var(--header-bg)]/20 backdrop-blur-sm">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-8 text-center sm:text-left">
          {/* Avatar Circle */}
          <div className="h-24 w-24 sm:h-32 sm:w-32 rounded-full bg-[var(--chip-bg)] border-2 border-[var(--chip-line)] overflow-hidden flex-shrink-0 shadow-sm flex items-center justify-center">
            <span className="text-4xl font-bold text-[var(--sea-ink)] font-serif">
              {user.name[0].toUpperCase()}
            </span>
          </div>

          {/* User Info */}
          <div className="flex-1">
            <h1 className="display-title text-3xl sm:text-4xl font-bold text-[var(--sea-ink)] mb-2 tracking-tight">
              {user.name}
            </h1>

            {user.bio && (
              <p className="text-[var(--sea-ink-soft)] text-lg leading-relaxed mb-6 max-w-2xl font-medium">
                {user.bio}
              </p>
            )}

            <div className="flex flex-wrap justify-center sm:justify-start items-center gap-6 text-sm font-bold text-[var(--sea-ink-soft)]">
              {/* <div className="flex items-center gap-2">
                <span className="text-[var(--sea-ink)]">{articleCount}</span>
                <span>Articles</span>
              </div>*/}

              {user.location && (
                <span className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[var(--sea-ink)]" />
                  {user.location}
                </span>
              )}

              {user.joined && (
                <span className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[var(--sea-ink)]" />
                  Joined {user.joined}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
