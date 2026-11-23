import { Link } from '@tanstack/react-router'
import { CalendarDays, Clock, MapPin, User } from 'lucide-react'

import {
  eventImageSrc,
  formatEventDate,
  formatEventTimeRange,
  type EventSummary,
} from '#/lib/events'

type EventCardProps = {
  event: EventSummary
  compact?: boolean
  showSummary?: boolean
}

const categoryStyles: Record<string, string> = {
  Workshop:
    'border-[var(--eco-green)] bg-[var(--eco-green)]/10 text-[var(--eco-green)]',
  Forum: 'border-[var(--lagoon)] bg-[var(--lagoon)]/10 text-[var(--lagoon)]',
  Volunteer: 'border-[#1e3a8a] bg-[#1e3a8a]/10 text-[#1e3a8a]',
  Market:
    'border-[var(--cg-accent)] bg-[var(--cg-accent)]/10 text-[var(--cg-accent)]',
  Screening: 'border-[#5b21b6] bg-[#5b21b6]/10 text-[#5b21b6]',
}

function categoryClass(category: string) {
  return (
    categoryStyles[category] ||
    'border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink-soft)]'
  )
}

export function EventCard({
  event,
  compact = false,
  showSummary = true,
}: EventCardProps) {
  const dateLabel = formatEventDate(event)
  const timeLabel = formatEventTimeRange(event)
  const imageSrc = eventImageSrc(event)

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[2rem] border border-[var(--line)] bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <Link
        to="/events/$eventId"
        params={{ eventId: event.slug }}
        className="absolute inset-0 z-10"
      >
        <span className="sr-only">View event: {event.title}</span>
      </Link>

      <div className="relative aspect-[16/10] overflow-hidden bg-[var(--header-bg)]">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={event.title}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="flex h-full w-full items-end bg-gradient-to-br from-[var(--cg-accent)]/20 via-white to-[var(--lagoon)]/18 p-6">
            <span className="rounded-full border border-white/80 bg-white/90 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[var(--sea-ink)]">
              {event.category}
            </span>
          </div>
        )}

        <div className="absolute left-4 top-4">
          <span
            className={`inline-flex rounded-full border px-3 py-1 text-[0.7rem] font-extrabold uppercase tracking-[0.16em] ${categoryClass(event.category)}`}
          >
            {event.category}
          </span>
        </div>
      </div>

      <div className={`flex flex-1 flex-col ${compact ? 'p-5' : 'p-6'}`}>
        <h3
          className={`font-extrabold leading-tight text-[var(--sea-ink)] transition-colors group-hover:text-[var(--cg-accent)] ${compact ? 'text-xl' : 'text-2xl'}`}
        >
          {event.title}
        </h3>

        {showSummary ? (
          <p
            className={`mt-3 text-[var(--sea-ink-soft)] ${compact ? 'line-clamp-3 text-sm leading-6' : 'line-clamp-3 text-base leading-7'}`}
          >
            {event.summary}
          </p>
        ) : null}

        <div
          className={`space-y-3 border-t border-[var(--line)] pt-4 text-sm font-semibold text-[var(--sea-ink-soft)] ${showSummary ? 'mt-6' : 'mt-4'}`}
        >
          <div className="flex items-center gap-3">
            <CalendarDays className="h-4 w-4 text-[var(--cg-accent)]" />
            <span>{dateLabel}</span>
          </div>
          <div className="flex items-center gap-3">
            <Clock className="h-4 w-4 text-[var(--cg-accent)]" />
            <span>{timeLabel}</span>
          </div>
          <div className="flex items-center gap-3">
            <MapPin className="h-4 w-4 text-[var(--cg-accent)]" />
            <span>{event.location}</span>
          </div>
          <div className="flex items-center gap-3">
            <User className="h-4 w-4 text-[var(--cg-accent)]" />
            <span>{event.host}</span>
          </div>
        </div>
      </div>
    </article>
  )
}
