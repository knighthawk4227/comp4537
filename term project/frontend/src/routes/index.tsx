import { useMemo, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { User, Calendar, TrendingUp, ArrowRight } from 'lucide-react'

import { apiFetch } from '#/lib/api'
import { articleImageSrc, normalizeArticleSummary } from '#/lib/articles'
import type { RawArticle } from '#/lib/articles'
import { EventCard } from '#/components/events/EventCard'
import { Button } from '#/components/ui/button'
import { TagBadge } from '#/components/ui/tag'
import LiveStreamSection from '#/components/home/LiveStreamSection'
import { normalizeEventSummary } from '#/lib/events'
import type { RawEvent } from '#/lib/events'

const ALL_CATEGORIES = [
  'Environment',
  'Politics',
  'Community',
  'World',
  'Technology',
  'Culture',
  'Health',
  'Education',
]

function formatDate(date?: string) {
  if (!date) return 'No date'

  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

export const Route = createFileRoute('/')({
  loader: async () => {
    const [rawArticles, rawEvents, livestream] = await Promise.all([
      apiFetch<RawArticle[]>('/api/articles').catch(
        () => [] as Array<RawArticle>,
      ),
      apiFetch<RawEvent[]>('/api/events?scope=upcoming&limit=4').catch(
        () => [] as Array<RawEvent>,
      ),
      apiFetch<any>('/api/live-stream').catch(() => null),
    ])

    return {
      articles: rawArticles.map(normalizeArticleSummary),
      events: rawEvents.map(normalizeEventSummary),
      livestream: livestream,
    }
  },
  component: App,
})

function App() {
  const { articles, events, livestream } = Route.useLoaderData()
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const mainFeature = articles.at(0)

  const filteredStories = useMemo(() => {
    return activeCategory
      ? articles.filter((story) => story.category === activeCategory)
      : articles
  }, [activeCategory, articles])

  const featuredGrid = filteredStories.slice(0, 2)
  const listStories = filteredStories.slice(2)

  return (
    <main className="mx-auto max-w-7xl animate-in px-4 pb-20 pt-20 duration-700 fade-in sm:px-6 lg:px-8">
      {mainFeature && (
        <section className="group relative mb-16 flex min-h-[60vh] cursor-pointer flex-col justify-end overflow-hidden rounded-[2.5rem] bg-[var(--sea-ink)] px-6 py-12 shadow-xl transition-all duration-500 hover:-translate-y-1 hover:shadow-2xl sm:px-12 sm:py-20">
          <Link
            to="/articles/$articleId"
            params={{ articleId: mainFeature.slug }}
            className="absolute inset-0 z-30"
          >
            <span className="sr-only">View {mainFeature.title}</span>
          </Link>

          <img
            src={articleImageSrc(mainFeature) ?? '../recent.jpg'}
            alt={mainFeature.title}
            className="absolute inset-0 z-0 h-full w-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
          />

          <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/40 to-transparent transition-opacity duration-500 group-hover:opacity-90" />

          <div className="relative z-20 mt-2 max-w-4xl translate-y-4 transition-transform duration-500 ease-out group-hover:translate-y-0">
            <TagBadge variant="accent" size="md" caps className="mb-5 w-fit">
              {mainFeature.category}
            </TagBadge>

            <h1 className="mb-6 max-w-4xl text-4xl font-extrabold leading-tight tracking-tight text-white drop-shadow-sm sm:text-5xl md:text-6xl">
              {mainFeature.title}
            </h1>

            <p className="mb-8 max-w-2xl line-clamp-2 text-base font-medium text-slate-200 sm:text-lg">
              {mainFeature.description}
            </p>

            <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-slate-300">
              <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur-md">
                <User className="h-4 w-4 text-[var(--cg-accent)]" />
                <span className="text-white">{mainFeature.author}</span>
              </div>

              <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur-md">
                <Calendar className="h-4 w-4 text-[var(--cg-accent)]" />
                <span className="text-white">
                  {formatDate(mainFeature.publishedAt)}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {livestream && livestream.isLive && (
        <LiveStreamSection
          isLive={livestream.isLive}
          viewers={347} // Fake viewers count for demo purposes
          streamUrl={livestream.streamUrl}
          title={livestream.title}
          description={livestream.description}
        />
      )}

      <div className="mt-16 flex flex-wrap items-center gap-3 border-b border-[var(--line)] pb-6">
        <button
          onClick={() => setActiveCategory(null)}
          className={`whitespace-nowrap rounded-[10px] border-2 border-[var(--sea-ink)] px-4 py-2.5 text-sm font-bold shadow-[4px_4px_0_var(--sea-ink)] transition-all ${
            !activeCategory
              ? 'bg-[var(--sea-ink)] text-white'
              : 'bg-[var(--paper-bg)] text-[var(--sea-ink)] hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[var(--paper-bg)] hover:shadow-[3px_3px_0_var(--sea-ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none'
          }`}
        >
          All Stories
        </button>

        {ALL_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`whitespace-nowrap rounded-[10px] border-2 border-[var(--sea-ink)] px-4 py-2.5 text-sm font-bold shadow-[4px_4px_0_var(--sea-ink)] transition-all ${
              activeCategory === cat
                ? 'bg-[var(--sea-ink)] text-white'
                : 'bg-[var(--paper-bg)] text-[var(--sea-ink)] hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[var(--paper-bg)] hover:shadow-[3px_3px_0_var(--sea-ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <section className="mt-12">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--cg-accent)]/10 text-[var(--cg-accent)]">
              <TrendingUp className="h-5 w-5" />
            </div>
            <h2 className="display-title text-3xl font-extrabold tracking-tight text-[var(--sea-ink)]">
              Featured Stories
            </h2>
          </div>
        </div>

        {filteredStories.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-[var(--line)] bg-white py-24 text-center">
            <p className="text-lg font-medium text-[var(--sea-ink-soft)]">
              No stories found in this category.
            </p>
            <Button
              variant="outline"
              className="mt-4 rounded-xl"
              onClick={() => setActiveCategory(null)}
            >
              Clear Filters
            </Button>
          </div>
        ) : (
          <>
            <div className="mb-12 grid gap-8 sm:grid-cols-2">
              {featuredGrid.map((story) => (
                <article
                  key={story.id}
                  className="group relative flex cursor-pointer flex-col overflow-hidden rounded-[2rem] border border-[var(--line)] bg-white transition-all duration-300 hover:-translate-y-2 hover:shadow-xl"
                >
                  <Link
                    to="/articles/$articleId"
                    params={{ articleId: story.slug }}
                    className="absolute inset-0 z-10"
                  >
                    <span className="sr-only">View {story.title}</span>
                  </Link>

                  <div className="relative aspect-[16/10] overflow-hidden">
                    <img
                      src={articleImageSrc(story) ?? '../recent.jpg'}
                      alt={story.title}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />

                    <TagBadge
                      variant="overlay"
                      size="md"
                      caps
                      className="absolute left-4 top-4 z-10"
                    >
                      {story.category}
                    </TagBadge>
                  </div>

                  <div className="flex flex-1 flex-col p-8">
                    <h3 className="mb-4 text-2xl font-bold leading-snug text-[var(--sea-ink)] transition-colors group-hover:text-[var(--cg-accent)]">
                      {story.title}
                    </h3>

                    <p className="mb-6 line-clamp-2 flex-1 text-base text-[var(--sea-ink-soft)]">
                      {story.description}
                    </p>

                    <div className="flex items-center justify-between border-t border-[var(--line)] pt-6">
                      <div className="flex items-center gap-2 text-sm font-bold text-[var(--sea-ink)]">
                        <User className="h-4 w-4 text-[var(--sea-ink-soft)]" />
                        {story.author}
                      </div>

                      <span className="text-sm font-medium text-[var(--sea-ink-soft)]">
                        {formatDate(story.publishedAt)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {listStories.length > 0 && (
              <div className="grid gap-6 md:grid-cols-2">
                {listStories.map((story) => (
                  <article
                    key={story.id}
                    className="group relative flex cursor-pointer flex-col gap-6 rounded-3xl border border-transparent bg-white p-4 transition-all duration-300 hover:border-[var(--line)] hover:shadow-md sm:flex-row"
                  >
                    <Link
                      to="/articles/$articleId"
                      params={{ articleId: story.slug }}
                      className="absolute inset-0 z-10"
                    >
                      <span className="sr-only">View {story.title}</span>
                    </Link>

                    <div className="aspect-[4/3] w-full flex-shrink-0 overflow-hidden rounded-2xl sm:w-40">
                      <img
                        src={articleImageSrc(story) ?? '../recent.jpg'}
                        alt={story.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    </div>

                    <div className="flex flex-col justify-center py-2 pr-4">
                      <TagBadge
                        variant="accent"
                        size="xs"
                        caps
                        className="mb-2 w-fit"
                      >
                        {story.category}
                      </TagBadge>

                      <h3 className="mb-3 text-xl font-bold leading-tight text-[var(--sea-ink)] transition-colors group-hover:text-[var(--cg-accent)]">
                        {story.title}
                      </h3>

                      <div className="mt-auto flex items-center gap-3 text-xs font-semibold text-[var(--sea-ink-soft)]">
                        <span className="flex items-center gap-1.5">
                          <User className="h-3 w-3" />
                          {story.author}
                        </span>

                        <span className="h-1 w-1 rounded-full bg-[var(--line)]" />

                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3 w-3" />
                          {formatDate(story.publishedAt)}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      <section className="mt-20 border-t border-[var(--line)] pt-16">
        <div className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--sea-ink)]/5 text-[var(--sea-ink)]">
              <Calendar className="h-5 w-5" />
            </div>

            <h2 className="display-title text-3xl font-extrabold tracking-tight text-[var(--sea-ink)]">
              Upcoming Events
            </h2>
          </div>
        </div>

        {events.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-[var(--line)] bg-white px-6 py-16 text-center">
            <p className="text-lg font-bold text-[var(--sea-ink)]">
              No events are listed yet.
            </p>
            <p className="mt-2 text-sm text-[var(--sea-ink-soft)]">
              Upcoming events will appear here as soon as they are added to the
              database.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {events.map((event) => (
              <EventCard key={event.id} event={event} compact />
            ))}
          </div>
        )}

        <div className="mt-8 flex justify-end">
          <Button asChild className="rounded-xl bg-[var(--sea-ink)] px-5 text-white">
            <Link to="/events" className="!text-white hover:!text-white">
              All Events
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </main>
  )
}
