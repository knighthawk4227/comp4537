import { createFileRoute } from '@tanstack/react-router'

import { EventsPage } from '#/components/events/EventsPage'
import { apiFetch } from '#/lib/api'
import { normalizeEventSummary, type RawEvent } from '#/lib/events'

export const Route = createFileRoute('/events/')({
  loader: async () => {
    try {
      const rawEvents = await apiFetch<RawEvent[]>('/api/events')
      return { events: rawEvents.map(normalizeEventSummary) }
    } catch {
      return { events: [] }
    }
  },
  component: EventsIndexRoute,
})

function EventsIndexRoute() {
  const { events } = Route.useLoaderData()
  return <EventsPage events={events} />
}
