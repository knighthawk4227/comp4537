import { Link } from '@tanstack/react-router'
import { ArrowRight, Images } from 'lucide-react'

const mediaCards = [
  {
    title: 'Gallery',
    to: '/media/gallery',
    description: 'Browse community images and videos.',
    Icon: Images,
    kicker: 'Visual archive',
    meta: '6 featured assets',
    preview:
      'https://images.unsplash.com/photo-1665315302321-46989ca7829a?q=80&w=900&auto=format&fit=crop',
  },
  // {
  //   title: 'P2P Stream',
  //   to: '/media/p2p-stream',
  //   description: 'Start a WebRTC session manually.',
  //   Icon: RadioTower,
  //   kicker: 'WebRTC demo',
  //   meta: 'Demo',
  //   preview:
  //     'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=900&auto=format&fit=crop',
  // },
] as const

export function MediaIndex() {
  return (
    <main className="page-wrap px-4 pb-16 pt-12">
      <section className="island-shell rise-in rounded-[2rem] p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="island-kicker mb-3">Media</p>
            <h1 className="display-title text-4xl font-bold leading-tight text-[var(--sea-ink)] sm:text-5xl">
              Community footage and live browser handoffs.
            </h1>
          </div>
          {/* <div className="grid gap-3 text-sm font-semibold text-[var(--sea-ink-soft)] sm:grid-cols-2 lg:w-[21rem]">*/}
          {/*   <div className="rounded-2xl border border-[var(--line)] bg-[var(--header-bg)]/70 p-4">*/}
          {/*     <Video className="mb-3 h-5 w-5 text-[var(--lagoon-deep)]" />*/}
          {/*     Images and videos*/}
          {/*   </div>*/}
          {/*   <div className="rounded-2xl border border-[var(--line)] bg-[var(--header-bg)]/70 p-4">*/}
          {/*     <ShieldCheck className="mb-3 h-5 w-5 text-[var(--lagoon-deep)]" />*/}
          {/*     Local-only demo*/}
          {/*   </div>*/}
          {/* </div>*/}
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-5 flex items-center gap-2">
          <Images className="h-6 w-6 text-[var(--lagoon)]" />
          <h2 className="display-title text-2xl font-bold text-[var(--sea-ink)]">
            Media tools
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {mediaCards.map(
            ({ title, to, description, kicker, meta, preview }) => (
              <Link
                key={title}
                to={to}
                className="group island-shell rise-in flex min-h-[26rem] flex-col overflow-hidden rounded-2xl no-underline transition-all hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative aspect-[4/3] overflow-hidden border-b border-[var(--line)]">
                  <img
                    src={preview}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
                  <div className="absolute left-4 top-4 rounded-full border border-white/35 bg-black/30 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                    {kicker}
                  </div>
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h3 className="display-title mb-3 text-3xl font-bold text-[var(--sea-ink)]">
                      {title}
                    </h3>
                    <p className="text-sm leading-7 text-[var(--sea-ink-soft)]">
                      {description}
                    </p>
                  </div>
                  <div className="mt-7 flex items-center justify-between border-t border-[var(--line)] pt-4">
                    <span className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--kicker)]">
                      {meta}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--sea-ink)] text-white transition group-hover:translate-x-1">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            ),
          )}
        </div>
      </section>
    </main>
  )
}
