import { BASE_URL } from '#/lib/api'

type RawEventImage = {
  id?: number
  storageKey?: string | null
  altText?: string | null
}

export type RawEvent = {
  id: number
  title?: string | null
  slug?: string | null
  summary?: string | null
  description?: string | null
  category?: string | null
  host?: string | null
  location?: string | null
  startsAt?: string | null
  endsAt?: string | null
  timezone?: string | null
  coverImageId?: number | null
  coverImage?: RawEventImage | null
  coverImageUrl?: string | null
  isPublished?: boolean | null
  createdAt?: string | null
  updatedAt?: string | null
}

export type EventImage = {
  id?: number
  storageKey?: string
  altText?: string
  url?: string
}

export type EventSummary = {
  id: number
  title: string
  slug: string
  summary: string
  description: string
  category: string
  host: string
  location: string
  startsAt: string
  endsAt?: string
  timezone: string
  coverImage?: EventImage
}

export type EventDetail = EventSummary

function fallbackSummary(event: RawEvent) {
  if (event.summary?.trim()) {
    return event.summary.trim()
  }

  if (event.description?.trim()) {
    return event.description.trim()
  }

  return 'Details will be posted soon.'
}

function normalizeCoverImage(event: RawEvent): EventImage | undefined {
  if (event.coverImage?.storageKey?.trim()) {
    return {
      id: event.coverImage.id,
      storageKey: event.coverImage.storageKey.trim(),
      altText: event.coverImage.altText?.trim() || undefined,
    }
  }

  if (event.coverImageUrl?.trim()) {
    return { url: event.coverImageUrl.trim() }
  }

  return undefined
}

export function normalizeEventSummary(event: RawEvent): EventSummary {
  const title = event.title?.trim() || 'Untitled Event'
  const slugSource = event.slug?.trim()

  return {
    id: event.id,
    title,
    slug: slugSource || String(event.id),
    summary: fallbackSummary(event),
    description: event.description?.trim() || fallbackSummary(event),
    category: event.category?.trim() || 'Community',
    host: event.host?.trim() || 'Common Ground',
    location: event.location?.trim() || 'Location to be announced',
    startsAt: event.startsAt || new Date(0).toISOString(),
    endsAt: event.endsAt ?? undefined,
    timezone: event.timezone?.trim() || 'America/Vancouver',
    coverImage: normalizeCoverImage(event),
  }
}

export function normalizeEventDetail(event: RawEvent): EventDetail {
  return normalizeEventSummary(event)
}

export function isUpcomingEvent(
  event: Pick<EventSummary, 'startsAt'>,
  now = new Date(),
) {
  return new Date(event.startsAt).getTime() >= now.getTime()
}

export function formatEventDate(
  event: Pick<EventSummary, 'startsAt' | 'timezone'>,
  options?: Intl.DateTimeFormatOptions,
) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: event.timezone,
    ...options,
  }).format(new Date(event.startsAt))
}

export function formatEventTimeRange(
  event: Pick<EventSummary, 'startsAt' | 'endsAt' | 'timezone'>,
) {
  const timeFormatter = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: event.timezone,
  })

  const startLabel = timeFormatter.format(new Date(event.startsAt))
  if (!event.endsAt) {
    return startLabel
  }

  const endLabel = timeFormatter.format(new Date(event.endsAt))
  return `${startLabel} - ${endLabel}`
}

export function formatEventDateTimeRange(event: EventSummary) {
  const dateLabel = formatEventDate(event)
  const timeLabel = formatEventTimeRange(event)
  return `${dateLabel} at ${timeLabel}`
}

export function eventImageSrc(event: { coverImage?: EventImage }) {
  if (event.coverImage?.storageKey) {
    return `${BASE_URL}/uploads/images/${event.coverImage.storageKey}`
  }

  return event.coverImage?.url
}
