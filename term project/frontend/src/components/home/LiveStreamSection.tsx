import { MdSensors, MdPeopleOutline } from 'react-icons/md'

type Props = {
  streamUrl?: string
  isLive?: boolean
  title?: string
  description?: string
  viewers?: number | string
}

export default function LiveStreamSection({
  streamUrl,
  isLive,
  title,
  description,
  viewers,
}: Props) {
  const getVideoId = (url?: string) => {
    if (!url) return null
    try {
      const u = new URL(url)
      return u.searchParams.get('v')
    } catch {
      const m = url.match(/v=([^&]+)/)
      return m ? m[1] : null
    }
  }

  const id = getVideoId(streamUrl)
  const embed = id
    ? `https://www.youtube.com/embed/${id}?autoplay=1&mute=1`
    : null

  return (
    <section className="mt-12 w-full rounded-2xl border border-[var(--line)] bg-[var(--header-bg)] p-6 text-[var(--sea-ink)] rise-in">
      <div className="mb-5 flex items-center gap-4">
        {isLive && (
          <div className="flex items-center gap-2 rounded-full bg-red-600 px-3 py-1 text-sm font-semibold text-white">
            <MdSensors className="animate-pulse" />
            LIVE
          </div>
        )}
        <div className="h-px flex-1 bg-[var(--line)]" />
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
        <div className="lg:w-1/2">
          <h2 className="text-2xl font-bold leading-tight sm:text-3xl">
            {title || 'Community Voices'}
          </h2>
          <p className="mt-3 text-sm leading-6 text-[var(--sea-ink-soft)] sm:text-base">
            {description || 'Join us for a live conversation.'}
          </p>
          {isLive && viewers && (
            <p className="mt-4 flex items-center gap-2 text-sm font-medium text-[var(--sea-ink-soft)]">
              <MdPeopleOutline /> {viewers} watching
            </p>
          )}
        </div>

        <div className="lg:w-1/2">
          {embed ? (
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-black shadow-lg">
              <iframe
                src={embed}
                title="stream"
                allow="autoplay; encrypted-media"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          ) : (
            <div className="flex aspect-video w-full items-center justify-center rounded-xl bg-black/40 text-sm text-white/60">
              Stream offline
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
