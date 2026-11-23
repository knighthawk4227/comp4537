import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  MdAdd,
  MdClose,
  MdDeleteOutline,
  MdEdit,
  MdEvent,
} from 'react-icons/md'
import { ImagePlus, Loader2 } from 'lucide-react'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Textarea } from '#/components/ui/textarea'
import { BASE_URL } from '#/lib/api'
import { eventImageSrc, formatEventDateTimeRange } from '#/lib/events'
import { SectionHeader, useBodyScrollLock } from './shared'
import type { AdminEvent, AdminEventInput } from './event-api'
import {
  createAdminEvent,
  deleteAdminEvent,
  listAdminEvents,
  updateAdminEvent,
} from './event-api'

const DEFAULT_TIMEZONE = 'America/Vancouver'

const emptyForm: AdminEventInput = {
  title: '',
  summary: '',
  description: '',
  category: 'Community',
  host: 'Common Ground',
  location: '',
  startsAt: '',
  endsAt: '',
  timezone: DEFAULT_TIMEZONE,
  coverImageId: undefined,
  coverImageUrl: '',
  isPublished: true,
}

function toDateTimeInput(value?: string) {
  if (!value) {
    return ''
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const offset = date.getTimezoneOffset()
  const localDate = new Date(date.getTime() - offset * 60_000)
  return localDate.toISOString().slice(0, 16)
}

function toApiDateTime(value: string) {
  return value ? new Date(value).toISOString() : ''
}

function formFromEvent(event: AdminEvent): AdminEventInput {
  return {
    title: event.title,
    summary: event.summary,
    description: event.description,
    category: event.category,
    host: event.host,
    location: event.location,
    startsAt: toDateTimeInput(event.startsAt),
    endsAt: toDateTimeInput(event.endsAt),
    timezone: event.timezone,
    coverImageId: event.coverImage?.id,
    coverImageUrl: eventImageSrc(event) ?? '',
    isPublished: event.isPublished,
  }
}

function statusLabel(event: AdminEvent) {
  const expiresAt = event.endsAt ?? event.startsAt
  const hasExpired = new Date(expiresAt).getTime() < Date.now()

  if (!event.isPublished) {
    return 'Draft'
  }
  if (hasExpired) {
    return 'Expired'
  }
  return 'Published'
}

function EventEditorOverlay({
  editingEventId,
  form,
  isSaving,
  isUploadingImage,
  error,
  onClose,
  onSubmit,
  onUpdateForm,
  onImageUpload,
  onClearCoverImage,
}: {
  editingEventId: number | null
  form: AdminEventInput
  isSaving: boolean
  isUploadingImage: boolean
  error: string
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>
  onUpdateForm: <K extends keyof AdminEventInput>(
    key: K,
    value: AdminEventInput[K],
  ) => void
  onImageUpload: (event: ChangeEvent<HTMLInputElement>) => Promise<void>
  onClearCoverImage: () => void
}) {
  useBodyScrollLock()

  if (typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[rgba(12,24,22,0.62)] p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={editingEventId === null ? 'Create event' : 'Edit event'}
    >
      <div className="flex h-full max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg-base)] shadow-2xl sm:max-h-[calc(100dvh-3rem)]">
        <div className="shrink-0 border-b border-[var(--line)] bg-[var(--header-bg)] px-4 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="m-0 text-2xl font-extrabold tracking-tight text-[var(--sea-ink)]">
                {editingEventId === null ? 'Create event' : 'Edit event'}
              </h3>
              <p className="m-0 mt-1 text-sm leading-6 text-[var(--sea-ink-soft)]">
                Fill out the event details and save when ready.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={onClose}
              aria-label="Close event editor"
              className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
            >
              <MdClose />
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <form onSubmit={(event) => void onSubmit(event)}>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="md:col-span-2">
                <span className="mb-2 block text-sm font-bold text-[var(--sea-ink)]">
                  Title
                </span>
                <Input
                  required
                  value={form.title}
                  onChange={(event) => onUpdateForm('title', event.target.value)}
                  placeholder="Community town hall"
                />
              </label>

              <label className="md:col-span-2">
                <span className="mb-2 block text-sm font-bold text-[var(--sea-ink)]">
                  Summary
                </span>
                <Textarea
                  value={form.summary}
                  onChange={(event) =>
                    onUpdateForm('summary', event.target.value)
                  }
                  placeholder="One short paragraph for cards and previews."
                />
              </label>

              <label className="md:col-span-2">
                <span className="mb-2 block text-sm font-bold text-[var(--sea-ink)]">
                  Description
                </span>
                <Textarea
                  value={form.description}
                  onChange={(event) =>
                    onUpdateForm('description', event.target.value)
                  }
                  placeholder="Full event details for the event page."
                  className="min-h-32"
                />
              </label>

              <label>
                <span className="mb-2 block text-sm font-bold text-[var(--sea-ink)]">
                  Category
                </span>
                <Input
                  value={form.category}
                  onChange={(event) =>
                    onUpdateForm('category', event.target.value)
                  }
                />
              </label>

              <label>
                <span className="mb-2 block text-sm font-bold text-[var(--sea-ink)]">
                  Host
                </span>
                <Input
                  value={form.host}
                  onChange={(event) => onUpdateForm('host', event.target.value)}
                />
              </label>

              <label>
                <span className="mb-2 block text-sm font-bold text-[var(--sea-ink)]">
                  Location
                </span>
                <Input
                  value={form.location}
                  onChange={(event) =>
                    onUpdateForm('location', event.target.value)
                  }
                  placeholder="123 Main Street"
                />
              </label>

              <label>
                <span className="mb-2 block text-sm font-bold text-[var(--sea-ink)]">
                  Timezone
                </span>
                <Input
                  value={form.timezone}
                  onChange={(event) =>
                    onUpdateForm('timezone', event.target.value)
                  }
                />
              </label>

              <label>
                <span className="mb-2 block text-sm font-bold text-[var(--sea-ink)]">
                  Starts at
                </span>
                <Input
                  required
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(event) =>
                    onUpdateForm('startsAt', event.target.value)
                  }
                />
              </label>

              <label>
                <span className="mb-2 block text-sm font-bold text-[var(--sea-ink)]">
                  Ends at
                </span>
                <Input
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(event) => onUpdateForm('endsAt', event.target.value)}
                />
              </label>

              <label className="md:col-span-2">
                <span className="mb-2 block text-sm font-bold text-[var(--sea-ink)]">
                  Cover image
                </span>
                {form.coverImageUrl ? (
                  <div className="relative overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--header-bg)]">
                    <img
                      src={form.coverImageUrl}
                      alt={form.title || 'Event cover'}
                      className="aspect-[16/9] w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={onClearCoverImage}
                      className="absolute right-3 top-3 rounded-lg border border-[var(--line)] bg-white/90 px-3 py-1.5 text-xs font-bold text-[var(--sea-ink)] backdrop-blur-sm transition hover:bg-[var(--link-bg-hover)]"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="flex h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--line)] transition hover:bg-[var(--link-bg-hover)]">
                    {isUploadingImage ? (
                      <Loader2 className="h-6 w-6 animate-spin text-[var(--sea-ink-soft)]" />
                    ) : (
                      <>
                        <ImagePlus className="h-8 w-8 text-[var(--sea-ink-soft)]" />
                        <span className="text-sm font-semibold text-[var(--sea-ink-soft)]">
                          Click to upload cover image
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) => void onImageUpload(event)}
                    />
                  </label>
                )}
              </label>
            </div>

            <label className="mt-4 flex items-center gap-3 text-sm font-bold text-[var(--sea-ink)]">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(event) =>
                  onUpdateForm('isPublished', event.target.checked)
                }
                className="h-4 w-4 rounded border-[var(--line)] accent-[var(--cg-accent)]"
              />
              Publish immediately
            </label>

            {error ? (
              <div className="mt-4 rounded-xl border border-[color-mix(in_oklab,var(--cg-accent)_28%,var(--line))] bg-[color-mix(in_oklab,var(--cg-accent)_8%,var(--header-bg))] px-4 py-3 text-sm font-bold text-[var(--cg-accent)]">
                {error}
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap gap-2">
              <Button type="submit" disabled={isSaving}>
                <MdEdit />
                {isSaving
                  ? 'Saving...'
                  : editingEventId === null
                    ? 'Create event'
                    : 'Update event'}
              </Button>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function EventManagementSection() {
  const [events, setEvents] = useState<Array<AdminEvent>>([])
  const [form, setForm] = useState<AdminEventInput>(emptyForm)
  const [editingEventId, setEditingEventId] = useState<number | null>(null)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    void loadEvents()
  }, [])

  async function loadEvents() {
    setIsLoading(true)
    setError('')

    try {
      setEvents(await listAdminEvents())
    } catch (err) {
      setEvents([])
      setError(err instanceof Error ? err.message : 'Could not load events')
    } finally {
      setIsLoading(false)
    }
  }

  function resetForm() {
    setEditingEventId(null)
    setForm(emptyForm)
    setError('')
  }

  function closeEditor() {
    setIsEditorOpen(false)
    resetForm()
  }

  function openCreateEditor() {
    resetForm()
    setIsEditorOpen(true)
  }

  function openEditEditor(event: AdminEvent) {
    setEditingEventId(event.id)
    setForm(formFromEvent(event))
    setError('')
    setIsEditorOpen(true)
  }

  function updateForm<K extends keyof AdminEventInput>(
    key: K,
    value: AdminEventInput[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    setIsUploadingImage(true)
    setError('')

    const body = new FormData()
    body.append('image', file)

    try {
      const response = await fetch(`${BASE_URL}/api/media/images`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error ?? 'Upload failed')
      }

      setForm((current) => ({
        ...current,
        coverImageId: data.mediaID,
        coverImageUrl: data.url,
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload image')
    } finally {
      setIsUploadingImage(false)
      event.target.value = ''
    }
  }

  function clearCoverImage() {
    setForm((current) => ({
      ...current,
      coverImageId: undefined,
      coverImageUrl: '',
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    setError('')
    setSuccessMessage('')

    const payload = {
      ...form,
      startsAt: toApiDateTime(form.startsAt),
      endsAt: toApiDateTime(form.endsAt),
    }

    try {
      const savedEvent =
        editingEventId === null
          ? await createAdminEvent(payload)
          : await updateAdminEvent(editingEventId, payload)

      setEvents((current) => {
        if (editingEventId === null) {
          return [...current, savedEvent].sort(
            (left, right) =>
              new Date(left.startsAt).getTime() -
              new Date(right.startsAt).getTime(),
          )
        }

        return current
          .map((existing) =>
            existing.id === savedEvent.id ? savedEvent : existing,
          )
          .sort(
            (left, right) =>
              new Date(left.startsAt).getTime() -
              new Date(right.startsAt).getTime(),
          )
      })

      setSuccessMessage(
        editingEventId === null ? 'Event created.' : 'Event updated.',
      )
      closeEditor()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save event')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete(event: AdminEvent) {
    const confirmed =
      typeof window === 'undefined' ||
      window.confirm(`Delete "${event.title}"? This cannot be undone.`)

    if (!confirmed) {
      return
    }

    setPendingDeleteId(event.id)
    setError('')
    setSuccessMessage('')

    try {
      await deleteAdminEvent(event.id)
      setEvents((current) => current.filter((item) => item.id !== event.id))

      if (editingEventId === event.id && isEditorOpen) {
        closeEditor()
      }

      setSuccessMessage('Event deleted.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete event')
    } finally {
      setPendingDeleteId(null)
    }
  }

  return (
    <section className="admin-panel rounded-2xl p-5 sm:p-6 lg:col-span-12">
      <SectionHeader
        icon={<MdEvent />}
        title="Community events moderation"
        summary="Create, update, unpublish, or remove events from the editorial dashboard."
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
            onClick={openCreateEditor}
          >
            <MdAdd />
            New event
          </Button>
        }
      />

      {error && !isEditorOpen ? (
        <div className="mb-5 rounded-xl border border-[color-mix(in_oklab,var(--cg-accent)_28%,var(--line))] bg-[color-mix(in_oklab,var(--cg-accent)_8%,var(--header-bg))] px-4 py-3 text-sm font-bold text-[var(--cg-accent)]">
          {error}
        </div>
      ) : null}

      {successMessage ? (
        <div className="mb-5 rounded-xl border border-[var(--line)] bg-[var(--header-bg)] px-4 py-3 text-sm font-bold text-[var(--sea-ink)]">
          {successMessage}
        </div>
      ) : null}

      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="m-0 text-lg font-extrabold text-[var(--sea-ink)]">
            Existing events
          </h3>
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--sea-ink-soft)]">
            {events.length} total
          </span>
        </div>

        {isLoading ? (
          <div className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm font-bold text-[var(--sea-ink-soft)]">
            Loading events...
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm font-bold text-[var(--sea-ink-soft)]">
            No events have been created yet.
          </div>
        ) : (
          <div className="space-y-3">
            {events.map((event) => {
              const busy = pendingDeleteId === event.id

              return (
                <article
                  key={event.id}
                  className="rounded-xl border border-[var(--line)] bg-white p-4 transition"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="m-0 text-base font-extrabold text-[var(--sea-ink)]">
                          {event.title}
                        </h4>
                        <span className="rounded-full border border-[var(--line)] bg-[var(--header-bg)] px-2.5 py-1 text-[0.65rem] font-extrabold uppercase tracking-[0.12em] text-[var(--sea-ink-soft)]">
                          {statusLabel(event)}
                        </span>
                      </div>
                      <p className="m-0 mt-2 text-sm font-semibold text-[var(--sea-ink-soft)]">
                        {formatEventDateTimeRange(event)}
                      </p>
                      <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
                        {event.location} · {event.host}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
                      onClick={() => openEditEditor(event)}
                    >
                      <MdEdit />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={busy}
                      className="border-[color-mix(in_oklab,var(--cg-accent)_28%,var(--line))] text-[var(--cg-accent)] hover:bg-[color-mix(in_oklab,var(--cg-accent)_10%,var(--paper-bg))]"
                      onClick={() => void handleDelete(event)}
                    >
                      <MdDeleteOutline />
                      {busy ? 'Deleting...' : 'Delete'}
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {isEditorOpen ? (
        <EventEditorOverlay
          editingEventId={editingEventId}
          form={form}
          isSaving={isSaving}
          isUploadingImage={isUploadingImage}
          error={error}
          onClose={closeEditor}
          onSubmit={handleSubmit}
          onUpdateForm={updateForm}
          onImageUpload={handleImageUpload}
          onClearCoverImage={clearCoverImage}
        />
      ) : null}
    </section>
  )
}
