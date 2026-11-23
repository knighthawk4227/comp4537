import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft, CalendarDays, Clock, MapPin, User } from 'lucide-react'

import { apiFetch } from '#/lib/api'
import {
  eventImageSrc,
  formatEventDate,
  formatEventTimeRange,
  normalizeEventDetail,
  type RawEvent,
} from '#/lib/events'

export const Route = createFileRoute('/events/$eventId')({
  loader: async ({ params }) => {
    const event = await apiFetch<RawEvent>(`/api/events/${params.eventId}`)
    return { event: normalizeEventDetail(event) }
  },
  component: EventDetailRoute,
})

function EventDetailRoute() {
  const { event } = Route.useLoaderData()
  const imageSrc = eventImageSrc(event)
  const body = event.description || event.summary
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)

  return (
    <main className="min-h-screen bg-white">
      <div className="sticky top-0 z-10 border-b border-[var(--line)] bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center px-4 sm:px-6">
          <Link
            to="/events"
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--sea-ink-soft)] transition-colors hover:text-[var(--sea-ink)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>
        </div>
      </div>

      <article className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
        <header className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
          <div>
            <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-[var(--cg-accent)]">
              {event.category}
            </p>
            <h1 className="mt-4 display-title text-4xl font-extrabold tracking-tight text-[var(--sea-ink)] sm:text-5xl">
              {event.title}
            </h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-[var(--sea-ink-soft)]">
              {event.summary}
            </p>
          </div>

          <div className="overflow-hidden rounded-[2rem] border border-[var(--line)] bg-[var(--header-bg)]">
            {imageSrc ? (
              <img
                src={imageSrc}
                alt={event.title}
                className="aspect-[4/3] w-full object-cover"
              />
            ) : (
              <div className="aspect-[4/3] bg-gradient-to-br from-[var(--cg-accent)]/20 via-white to-[var(--lagoon)]/20" />
            )}
          </div>
        </header>

        <section className="mt-10 grid gap-4 rounded-[2rem] border border-[var(--line)] bg-[var(--header-bg)] p-6 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[var(--line)] bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--cg-accent)]">
              <CalendarDays className="h-4 w-4" />
              Date
            </div>
            <p className="mt-3 text-base font-bold text-[var(--sea-ink)]">
              {formatEventDate(event)}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--cg-accent)]">
              <Clock className="h-4 w-4" />
              Time
            </div>
            <p className="mt-3 text-base font-bold text-[var(--sea-ink)]">
              {formatEventTimeRange(event)}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--cg-accent)]">
              <MapPin className="h-4 w-4" />
              Location
            </div>
            <p className="mt-3 text-base font-bold text-[var(--sea-ink)]">
              {event.location}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-white p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--cg-accent)]">
              <User className="h-4 w-4" />
              Host
            </div>
            <p className="mt-3 text-base font-bold text-[var(--sea-ink)]">
              {event.host}
            </p>
          </div>
        </section>

        <section className="prose prose-lg mt-12 max-w-none text-[var(--sea-ink)]">
          {paragraphs.map((paragraph, index) => (
            <p key={`${event.id}-${index}`}>{paragraph}</p>
          ))}
        </section>
      </article>
    </main>
  )
}
