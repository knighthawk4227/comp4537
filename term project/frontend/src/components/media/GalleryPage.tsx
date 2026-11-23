import { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  Camera,
  Clock,
  FileVideo,
  Image as ImageIcon,
  MapPin,
  Tag,
  X,
} from 'lucide-react'
import { Button } from '#/components/ui/button'
import { TagBadge, TagList } from '#/components/ui/tag'
import type { MediaAsset } from '#/data/media'
import { mediaAssets } from '#/data/media'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${value}T12:00:00`))
}

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(`${value}T12:00:00`))
}

function formatMonth(value: string) {
  return new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${value}-01T12:00:00`))
}

export function GalleryPage() {
  const [selectedAsset, setSelectedAsset] = useState<MediaAsset | null>(null)

  const groupedAssets = useMemo(() => {
    return mediaAssets.reduce<Record<string, Array<MediaAsset>>>(
      (groups, asset) => {
        const month = asset.date.slice(0, 7)
        groups[month] = [...(groups[month] ?? []), asset]
        return groups
      },
      {},
    )
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setSelectedAsset(null)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <main className="page-wrap px-4 pb-16 pt-12">
      <section className="mb-9 flex flex-col gap-4 border-b border-[var(--line)] pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="island-kicker mb-3">Gallery</p>
          <h1 className="display-title text-4xl font-bold text-[var(--sea-ink)] sm:text-5xl">
            Media by month
          </h1>
        </div>
        <p className="max-w-md text-sm leading-7 text-[var(--sea-ink-soft)]">
          Review recent images and video clips with metadata preserved beside
          the large preview.
        </p>
      </section>

      <div className="space-y-10">
        {Object.entries(groupedAssets).map(([month, assets]) => (
          <section key={month}>
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--header-bg)] text-[var(--lagoon-deep)] shadow-sm">
                <CalendarDays className="h-5 w-5" />
              </span>
              <h2 className="display-title text-2xl font-bold text-[var(--sea-ink)]">
                {formatMonth(month)}
              </h2>
              <span
                className="h-px w-24 bg-[var(--line)] sm:w-40"
                aria-hidden="true"
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {assets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => setSelectedAsset(asset)}
                  className="group feature-card min-h-[22rem] overflow-hidden rounded-2xl border border-[var(--line)] text-left focus-visible:ring-[3px] focus-visible:ring-[var(--lagoon)]/35"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <img
                      src={asset.poster ?? asset.src}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                  </div>

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="min-w-0 flex-1 text-lg font-bold text-[var(--sea-ink)]">
                        {asset.name}
                      </h3>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--sea-ink-soft)]">
                      {asset.description}
                    </p>
                    <div className="mt-5 flex items-center justify-between border-t pt-4 text-xs font-bold text-[var(--sea-ink-soft)]">
                      <span>{asset.author}</span>
                      <TagBadge
                        size="md"
                        icon={
                          asset.type === 'video' ? (
                            <FileVideo className="h-3.5 w-3.5" />
                          ) : (
                            <ImageIcon className="h-3.5 w-3.5" />
                          )
                        }
                      >
                        {asset.type === 'video' ? (
                          <>
                            video
                            <span className="text-[var(--sea-ink-soft)]">
                              {formatShortDate(asset.date)}
                            </span>
                          </>
                        ) : (
                          <>
                            image
                            <span className="text-[var(--sea-ink-soft)]">
                              {formatShortDate(asset.date)}
                            </span>
                          </>
                        )}
                      </TagBadge>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      {selectedAsset && (
        <MediaOverlay
          asset={selectedAsset}
          onClose={() => setSelectedAsset(null)}
        />
      )}
    </main>
  )
}

function MediaOverlay({
  asset,
  onClose,
}: {
  asset: MediaAsset
  onClose: () => void
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-overlay-title"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="island-shell grid max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-[2rem] lg:grid-cols-[1.35fr_0.65fr]">
        <div className="flex min-h-[22rem] items-center justify-center bg-black">
          {asset.type === 'video' ? (
            <video
              src={asset.src}
              poster={asset.poster}
              controls
              className="max-h-[72vh] w-full bg-black object-contain"
            />
          ) : (
            <img
              src={asset.src}
              alt={asset.name}
              className="max-h-[72vh] w-full object-contain"
            />
          )}
        </div>

        <aside className="overflow-y-auto bg-[var(--surface-strong)] p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="island-kicker mb-2">{asset.type}</p>
              <h2
                id="media-overlay-title"
                className="display-title text-3xl font-bold text-[var(--sea-ink)]"
              >
                {asset.name}
              </h2>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onClose}
              className="rounded-full border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
              aria-label="Close media preview"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <p className="mt-5 text-sm leading-7 text-[var(--sea-ink-soft)]">
            {asset.description}
          </p>

          <dl className="mt-8 grid gap-4 text-sm">
            {[
              {
                label: 'Captured',
                value: formatDate(asset.date),
                icon: CalendarDays,
              },
              { label: 'Location', value: asset.location, icon: MapPin },
              { label: 'Author', value: asset.author, icon: Camera },
              {
                label: asset.type === 'video' ? 'Duration' : 'Dimensions',
                value: asset.duration ?? asset.dimensions,
                icon: Clock,
              },
              { label: 'File size', value: asset.size, icon: Tag },
            ].map((detail) => {
              const Icon = detail.icon

              return (
                <div
                  key={detail.label}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--chip-bg)] p-4"
                >
                  <dt className="flex items-center gap-2 text-xs font-bold uppercase text-[var(--sea-ink-soft)]">
                    <Icon className="h-4 w-4 text-[var(--lagoon-deep)]" />
                    {detail.label}
                  </dt>
                  <dd className="mt-2 font-semibold text-[var(--sea-ink)]">
                    {detail.value}
                  </dd>
                </div>
              )
            })}
          </dl>

          <div className="mt-8">
            <h3 className="text-sm font-bold text-[var(--sea-ink)]">Tags</h3>
            <TagList tags={asset.tags} size="sm" caps className="mt-3 gap-2" />
          </div>
        </aside>
      </div>
    </div>
  )
}
