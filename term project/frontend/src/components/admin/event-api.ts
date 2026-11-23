import { apiFetch } from '#/lib/api'
import type { RawEvent } from '#/lib/events'
import { normalizeEventSummary } from '#/lib/events'

export type AdminEvent = ReturnType<typeof normalizeAdminEvent>

export type AdminEventInput = {
  title: string
  summary: string
  description: string
  category: string
  host: string
  location: string
  startsAt: string
  endsAt: string
  timezone: string
  coverImageId?: number
  coverImageUrl: string
  isPublished: boolean
}

export function listAdminEvents(scope = 'all') {
  const params = new URLSearchParams({ scope })
  return apiFetch<Array<RawEvent>>(
    `/api/admin/events?${params.toString()}`,
  ).then((events) => events.map(normalizeAdminEvent))
}

export function createAdminEvent(input: AdminEventInput) {
  return apiFetch<RawEvent>('/api/admin/events', {
    method: 'POST',
    body: JSON.stringify(input),
  }).then(normalizeAdminEvent)
}

export function updateAdminEvent(id: number, input: AdminEventInput) {
  return apiFetch<RawEvent>(`/api/admin/events/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  }).then(normalizeAdminEvent)
}

export function deleteAdminEvent(id: number) {
  return apiFetch<{ success: boolean }>(`/api/admin/events/${id}`, {
    method: 'DELETE',
  })
}

export function normalizeAdminEvent(event: RawEvent) {
  const summary = normalizeEventSummary(event)
  const createdAt = event.createdAt ?? summary.startsAt
  const updatedAt = event.updatedAt ?? createdAt

  return {
    ...summary,
    isPublished: event.isPublished ?? true,
    createdAt,
    updatedAt,
  }
}
