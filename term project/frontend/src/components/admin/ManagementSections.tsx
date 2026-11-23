import { useEffect, useState } from 'react'
import type { ChangeEvent, DragEvent, FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { TagBadge } from '#/components/ui/tag'
import type { Issue } from '#/data/issues'
import {
  MdAdd,
  MdBarChart,
  MdClose,
  MdDeleteOutline,
  MdEdit,
  MdEvent,
  MdFileUpload,
  MdGroups,
  MdLabel,
  MdOutlineAdminPanelSettings,
  MdSensors,
  MdVideoLibrary,
} from 'react-icons/md'
import { eventModeration, users } from './data'
import { CardImage, SectionHeader, TagChips, useBodyScrollLock } from './shared'
import type { AdminSiteStats, SiteStat, TagItem } from './types'
import { BASE_URL } from '#/lib/api'
import type { ArchiveUploadInput } from './api'

export function TagManagerSection({
  tags,
  isLoading,
  error,
}: {
  tags: Array<TagItem>
  isLoading: boolean
  error?: string
}) {
  return (
    <section className="admin-panel rounded-2xl p-5 sm:p-6 lg:col-span-6">
      <SectionHeader
        icon={<MdLabel />}
        title="Tag manage"
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
          >
            <MdAdd />
            Add tag
          </Button>
        }
      />

      {isLoading ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm font-bold text-[var(--sea-ink-soft)]">
          Loading tags from database...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color-mix(in_oklab,var(--cg-accent)_34%,var(--line))] bg-[color-mix(in_oklab,var(--cg-accent)_7%,var(--surface))] p-6 text-center text-sm font-bold text-[var(--cg-accent)]">
          {error}
        </div>
      ) : tags.length ? (
        <div className="max-h-44 overflow-y-auto pr-1">
          <div className="flex flex-wrap gap-2.5">
            {tags.map((tag) => (
              <TagBadge key={tag.name} size="sm" caps className="max-w-full">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate">{tag.name}</span>
                  <span className="h-3 w-px bg-current opacity-25" />
                  <span className="whitespace-nowrap opacity-75">
                    {tag.count} articles
                  </span>
                  <button
                    type="button"
                    aria-label={`Manage ${tag.name} tag`}
                    className="-mr-1 grid h-5 w-5 place-items-center rounded-full text-current transition-colors hover:bg-current/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/30"
                  >
                    <MdEdit className="text-sm" />
                  </button>
                </span>
              </TagBadge>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm font-bold text-[var(--sea-ink-soft)]">
          No article tags found.
        </div>
      )}
    </section>
  )
}

export function UserAccountsSection() {
  return (
    <section className="admin-panel rounded-2xl p-5 sm:p-6 lg:col-span-6">
      <SectionHeader icon={<MdGroups />} title="Moderate user accounts" />

      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
        {users.map((user, index) => (
          <div
            key={user.name}
            className={`grid gap-3 p-4 sm:grid-cols-[1fr_auto] sm:items-center ${
              index > 0 ? 'border-t border-[var(--line)]' : ''
            }`}
          >
            <div className="min-w-0">
              <p className="m-0 text-sm font-extrabold text-[var(--sea-ink)]">
                {user.name}
              </p>
              <p className="m-0 mt-1 text-xs font-semibold text-[var(--sea-ink-soft)]">
                {user.articles} articles
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
              >
                <MdOutlineAdminPanelSettings />
                {user.role}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
              >
                <MdEdit />
                Modify
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function LiveStreamManagementSection() {
  // Set to empty states at first.
  const [draft, setDraft] = useState({
    isLive: false,
    streamUrl: '',
    title: '',
    description: '',
  })

  // Fetch data from Go when the admin panel loads
  useEffect(() => {
    fetch(`${BASE_URL}/api/live-stream`)
      .then((res) => res.json())
      .then((data) => setDraft(data))
      .catch(() => console.error('Failed to load stream data'))
  }, [])

  function updateDraft(field: string, value: string | boolean) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  // When admin clicks update, PUT all data.
  async function handleSave() {
    try {
      const res = await fetch(`${BASE_URL}/api/admin/live-stream`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(draft),
      })

      if (res.ok) {
        alert('Livestream updated on the frontend.')
      } else {
        alert('Failed to update.')
      }
    } catch (err) {
      alert('The connection is dead.')
    }
  }

  return (
    <section className="admin-panel rounded-2xl p-5 sm:p-6 lg:col-span-6 bg-white border border-[var(--line)]">
      <SectionHeader
        icon={<MdSensors />}
        title="Live stream section"
        action={
          <Button
            type="button"
            onClick={handleSave}
            variant="outline"
            size="sm"
            className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
          >
            <MdEdit className="mr-2 h-4 w-4" />
            Update
          </Button>
        }
      />

      {/* Form fields for title and description */}
      <div className="mt-6 space-y-5">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={draft.isLive}
            onChange={(e) => updateDraft('isLive', e.target.checked)}
            className="h-5 w-5 rounded border-[var(--line)] accent-red-600 cursor-pointer"
          />
          <span className="font-bold text-red-600">LIVE</span>
        </label>

        <div>
          <label className="block text-sm font-semibold text-[var(--sea-ink)] mb-1">
            YouTube URL
          </label>
          <input
            type="text"
            value={draft.streamUrl}
            onChange={(e) => updateDraft('streamUrl', e.target.value)}
            className="w-full rounded-xl border border-[var(--line)] p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--sea-ink)]"
            placeholder="https://www.youtube.com/watch?v=..."
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[var(--sea-ink)] mb-1">
            Title
          </label>
          <input
            type="text"
            value={draft.title}
            onChange={(e) => updateDraft('title', e.target.value)}
            className="w-full rounded-xl border border-[var(--line)] p-3 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--sea-ink)]"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-[var(--sea-ink)] mb-1">
            Description
          </label>
          <textarea
            value={draft.description}
            onChange={(e) => updateDraft('description', e.target.value)}
            className="w-full rounded-xl border border-[var(--line)] p-3 text-sm h-24 focus:outline-none focus:ring-1 focus:ring-[var(--sea-ink)]"
          />
        </div>
      </div>
    </section>
  )
}

export function ArchiveManagementSection({
  issues,
  isLoading,
  error,
  actionPendingFilename,
  onUploadArchive,
  onDeleteArchive,
}: {
  issues: Array<Issue>
  isLoading: boolean
  error?: string
  actionPendingFilename?: string | null
  onUploadArchive: (input: ArchiveUploadInput) => Promise<void>
  onDeleteArchive: (issue: Issue) => void
}) {
  const [isAddArchiveOpen, setIsAddArchiveOpen] = useState(false)

  return (
    <>
      <section className="admin-panel rounded-2xl p-5 sm:p-6 lg:col-span-6">
        <SectionHeader
          icon={<MdVideoLibrary />}
          title="Archive manage"
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
              onClick={() => setIsAddArchiveOpen(true)}
            >
              <MdAdd />
              Add archive
            </Button>
          }
        />

        {isLoading ? (
          <div className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm font-bold text-[var(--sea-ink-soft)]">
            Loading archives...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-dashed border-[color-mix(in_oklab,var(--cg-accent)_34%,var(--line))] bg-[color-mix(in_oklab,var(--cg-accent)_7%,var(--surface))] p-6 text-center text-sm font-bold text-[var(--cg-accent)]">
            {error}
          </div>
        ) : issues.length ? (
          <div className="max-h-80 overflow-y-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
            {issues.map((issue, index) => (
              <div
                key={`${issue.num}-${issue.date}`}
                className={`grid gap-3 p-4 sm:grid-cols-[1fr_auto] sm:items-center ${
                  index > 0 ? 'border-t border-[var(--line)]' : ''
                }`}
              >
                <div className="min-w-0">
                  <p className="m-0 truncate text-sm font-extrabold text-[var(--sea-ink)]">
                    {issue.filename || `Common Ground ${issue.num}`}
                  </p>
                  <p className="m-0 mt-1 truncate text-xs font-semibold text-[var(--sea-ink-soft)]">
                    Common Ground {issue.num} · {issue.date}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={actionPendingFilename === issue.filename}
                  onClick={() => onDeleteArchive(issue)}
                  className="border-[color-mix(in_oklab,var(--cg-accent)_28%,var(--line))] text-[var(--cg-accent)] hover:bg-[color-mix(in_oklab,var(--cg-accent)_10%,var(--paper-bg))]"
                >
                  <MdDeleteOutline />
                  {actionPendingFilename === issue.filename
                    ? 'Deleting...'
                    : 'Delete'}
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[var(--line)] p-6 text-center text-sm font-bold text-[var(--sea-ink-soft)]">
            No archives found.
          </div>
        )}
      </section>

      {isAddArchiveOpen ? (
        <AddArchiveOverlay
          onClose={() => setIsAddArchiveOpen(false)}
          onUploadArchive={onUploadArchive}
        />
      ) : null}
    </>
  )
}

function AddArchiveOverlay({
  onClose,
  onUploadArchive,
}: {
  onClose: () => void
  onUploadArchive: (input: ArchiveUploadInput) => Promise<void>
}) {
  useBodyScrollLock()

  const [archiveName, setArchiveName] = useState('')
  const [archiveDate, setArchiveDate] = useState('')
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null)
  const [coverImageFileName, setCoverImageFileName] = useState('')
  const [coverImageFileError, setCoverImageFileError] = useState('')
  const [isCoverImageDragging, setIsCoverImageDragging] = useState(false)
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [pdfFileName, setPdfFileName] = useState('')
  const [pdfFileError, setPdfFileError] = useState('')
  const [isPdfDragging, setIsPdfDragging] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!pdfFile) {
      setPdfFileError('Select a PDF file.')
      return
    }

    if (!coverImageFile) {
      setCoverImageFileError('Select a cover image.')
      return
    }

    setIsSubmitting(true)
    setSubmitError('')

    try {
      await onUploadArchive({
        name: archiveName,
        date: archiveDate,
        pdf: pdfFile,
        coverImage: coverImageFile,
      })
      onClose()
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Could not upload archive',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  function selectCoverImageFile(file: File | undefined) {
    if (!file) return

    setCoverImageFile(file)
    setCoverImageFileName(file.name)
    setCoverImageFileError('')
  }

  function selectPdfFile(file: File | undefined) {
    if (!file) return

    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf')

    if (!isPdf) {
      setPdfFile(null)
      setPdfFileName('')
      setPdfFileError('Select a PDF file.')
      return
    }

    setPdfFile(file)
    setPdfFileName(file.name)
    setPdfFileError('')
  }

  function handleCoverImageInputChange(event: ChangeEvent<HTMLInputElement>) {
    selectCoverImageFile(event.target.files?.[0])
  }

  function handleCoverImageDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsCoverImageDragging(true)
  }

  function handleCoverImageDragLeave(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsCoverImageDragging(false)
  }

  function handleCoverImageDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsCoverImageDragging(false)
    selectCoverImageFile(event.dataTransfer.files[0])
  }

  function handlePdfInputChange(event: ChangeEvent<HTMLInputElement>) {
    selectPdfFile(event.target.files?.[0])
  }

  function handlePdfDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsPdfDragging(true)
  }

  function handlePdfDragLeave(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsPdfDragging(false)
  }

  function handlePdfDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsPdfDragging(false)
    selectPdfFile(event.dataTransfer.files[0])
  }

  if (typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-[rgba(12,24,22,0.62)] p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Add archive"
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg-base)] shadow-2xl sm:max-h-[calc(100dvh-3rem)]">
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--line)] bg-[var(--header-bg)] px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="m-0 text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--cg-accent)]">
              Archive upload
            </p>
            <h2 className="m-0 mt-1 truncate text-2xl font-extrabold tracking-tight text-[var(--sea-ink)]">
              Add archive
            </h2>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close add archive"
            className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
          >
            <MdClose />
          </Button>
        </div>

        <form
          className="grid gap-4 overflow-y-auto px-4 py-4 sm:px-6"
          onSubmit={handleSubmit}
        >
          <label className="grid gap-2 text-sm font-bold text-[var(--sea-ink)]">
            Name
            <Input
              required
              value={archiveName}
              onChange={(event) => setArchiveName(event.target.value)}
              placeholder="archive name"
              className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)]"
            />
          </label>

          <label className="grid gap-2 text-sm font-bold text-[var(--sea-ink)]">
            Date
            <Input
              required
              type="date"
              min="0001-01-01"
              max="9999-12-31"
              value={archiveDate}
              onChange={(event) => setArchiveDate(event.target.value)}
              className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)]"
            />
          </label>

          <div className="grid gap-2 text-sm font-bold text-[var(--sea-ink)]">
            Cover image
            <label
              className={`grid min-h-32 cursor-pointer place-items-center rounded-xl border border-dashed p-5 text-center transition-colors ${
                isCoverImageDragging
                  ? 'border-[var(--sea-ink)] bg-[var(--link-bg-hover)]'
                  : 'border-[var(--line)] bg-[var(--header-bg)] hover:bg-[var(--link-bg-hover)]'
              }`}
              onDragOver={handleCoverImageDragOver}
              onDragLeave={handleCoverImageDragLeave}
              onDrop={handleCoverImageDrop}
            >
              <input
                required
                type="file"
                onChange={handleCoverImageInputChange}
                className="sr-only"
              />
              <span className="grid justify-items-center gap-2">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--sea-ink)]/5 text-xl text-[var(--sea-ink)]">
                  <MdFileUpload />
                </span>
                <span className="text-sm font-extrabold text-[var(--sea-ink)]">
                  {coverImageFileName || 'Drop cover image here or click'}
                </span>
                <span className="text-xs font-semibold text-[var(--sea-ink-soft)]">
                  Any browser-loadable image format
                </span>
              </span>
            </label>
            {coverImageFileError ? (
              <p className="m-0 text-sm font-bold text-[var(--cg-accent)]">
                {coverImageFileError}
              </p>
            ) : null}
          </div>

          <div className="grid gap-2 text-sm font-bold text-[var(--sea-ink)]">
            PDF file
            <label
              className={`grid min-h-36 cursor-pointer place-items-center rounded-xl border border-dashed p-6 text-center transition-colors ${
                isPdfDragging
                  ? 'border-[var(--sea-ink)] bg-[var(--link-bg-hover)]'
                  : 'border-[var(--line)] bg-[var(--header-bg)] hover:bg-[var(--link-bg-hover)]'
              }`}
              onDragOver={handlePdfDragOver}
              onDragLeave={handlePdfDragLeave}
              onDrop={handlePdfDrop}
            >
              <input
                required
                type="file"
                accept="application/pdf,.pdf"
                onChange={handlePdfInputChange}
                className="sr-only"
              />
              <span className="grid justify-items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-[var(--sea-ink)]/5 text-2xl text-[var(--sea-ink)]">
                  <MdFileUpload />
                </span>
                <span className="text-sm font-extrabold text-[var(--sea-ink)]">
                  {pdfFileName || 'Drop PDF here or click to upload'}
                </span>
                <span className="text-xs font-semibold text-[var(--sea-ink-soft)]">
                  PDF only
                </span>
              </span>
            </label>
            {pdfFileError ? (
              <p className="m-0 text-sm font-bold text-[var(--cg-accent)]">
                {pdfFileError}
              </p>
            ) : null}
          </div>

          {submitError ? (
            <p className="m-0 rounded-xl border border-[color-mix(in_oklab,var(--cg-accent)_28%,var(--line))] bg-[color-mix(in_oklab,var(--cg-accent)_8%,var(--header-bg))] px-4 py-3 text-sm font-bold text-[var(--cg-accent)]">
              {submitError}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--line)] pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
            >
              <MdFileUpload />
              {isSubmitting ? 'Uploading...' : 'Upload'}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}

export function SiteStatisticsSection({
  stats,
  isLoading,
  error,
}: {
  stats: AdminSiteStats | null
  isLoading: boolean
  error?: string
}) {
  const siteStats = statsToCards(stats)

  return (
    <section className="admin-panel rounded-2xl p-5 sm:p-6 lg:col-span-12">
      <SectionHeader icon={<MdBarChart />} title="Site statistics" />

      {error ? (
        <div className="rounded-xl border border-dashed border-[color-mix(in_oklab,var(--cg-accent)_34%,var(--line))] bg-[color-mix(in_oklab,var(--cg-accent)_7%,var(--surface))] p-6 text-center text-sm font-bold text-[var(--cg-accent)]">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {siteStats.map((stat) => (
            <div
              key={stat.label}
              className="admin-tile rounded-xl border border-[var(--line)] p-3 sm:p-5"
            >
              <p className="m-0 text-[0.58rem] font-extrabold uppercase tracking-[0.1em] text-[var(--cg-accent)] sm:text-xs sm:tracking-[0.14em]">
                {stat.label}
              </p>
              <div className="mt-2 flex items-end justify-between gap-3 sm:mt-4 sm:gap-4">
                <strong className="display-title text-2xl leading-none text-[var(--sea-ink)] sm:text-4xl">
                  {isLoading ? '...' : stat.value}
                </strong>
              </div>
              <p className="m-0 mt-2 text-xs font-semibold leading-5 text-[var(--sea-ink-soft)] sm:mt-3 sm:text-sm">
                {stat.detail}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function statsToCards(stats: AdminSiteStats | null): Array<SiteStat> {
  return [
    {
      label: 'Published articles',
      value: formatCount(stats?.publishedArticles),
      detail: 'Live articles visible to readers',
    },
    {
      label: 'User accounts',
      value: formatCount(stats?.userAccounts),
      detail: 'Registered user profiles',
    },
    {
      label: 'Upcoming events',
      value: formatCount(stats?.upcomingEvents),
      detail: 'Published events scheduled ahead',
    },
  ]
}

function formatCount(value: number | undefined) {
  return value === undefined ? '0' : value.toLocaleString()
}

function EventActions({ eventName }: { eventName: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        aria-label={`Add event near ${eventName}`}
        className="border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
      >
        <MdAdd />
        Add
      </Button>
      <Button
        variant="outline"
        size="sm"
        aria-label={`Modify ${eventName}`}
        className="border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
      >
        <MdEdit />
        Modify
      </Button>
      <Button
        variant="outline"
        size="sm"
        aria-label={`Delete ${eventName}`}
        className="border-[color-mix(in_oklab,var(--cg-accent)_28%,var(--line))] text-[var(--cg-accent)] hover:bg-[color-mix(in_oklab,var(--cg-accent)_10%,var(--paper-bg))]"
      >
        <MdDeleteOutline />
        Delete
      </Button>
    </div>
  )
}

export function CommunityEventsSection() {
  return (
    <section className="admin-panel rounded-2xl p-5 sm:p-6 lg:col-span-12">
      <SectionHeader icon={<MdEvent />} title="Community events moderation" />

      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
        {eventModeration.map((event, index) => (
          <div
            key={event.name}
            className={`group grid gap-4 p-4 lg:grid-cols-[6.5rem_1.2fr_0.8fr_auto] lg:items-center ${
              index > 0 ? 'border-t border-[var(--line)]' : ''
            }`}
          >
            <CardImage
              src={event.image}
              alt={event.imageAlt}
              position={event.imagePosition}
              className="h-28 lg:h-20"
            />
            <div className="min-w-0">
              <div className="mb-2">
                <h3 className="m-0 text-base font-extrabold text-[var(--sea-ink)] text-wrap">
                  {event.name}
                </h3>
                <TagChips tagNames={event.tags} className="mt-2" />
              </div>
              <p className="m-0 text-sm leading-6 text-[var(--sea-ink-soft)]">
                Hosted by {event.host}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] px-4 py-3">
              <p className="m-0 text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--cg-accent)]">
                Date
              </p>
              <p className="m-0 mt-1 text-sm font-bold text-[var(--sea-ink)]">
                {event.date} · {event.attendance}
              </p>
            </div>
            <EventActions eventName={event.name} />
          </div>
        ))}
      </div>
    </section>
  )
}
