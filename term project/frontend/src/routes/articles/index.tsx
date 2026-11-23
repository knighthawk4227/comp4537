import { createFileRoute } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
import { Search, X } from 'lucide-react'
import ArticleCard from '@/components/articles/ArticleCard'
import { BASE_URL } from '#/lib/api'
import {
  normalizeArticleSummary,
  type RawArticle,
  type ArticleSummary,
} from '#/lib/articles'
import { CATEGORIES } from '#/data/categories'

export const Route = createFileRoute('/articles/')({
  loader: async () => {
    const res = await fetch(`${BASE_URL}/api/articles`)
    if (!res.ok) {
      throw new Error('Failed to fetch articles')
    }
    const articles = ((await res.json()) as Array<RawArticle>).map(
      normalizeArticleSummary,
    ) as Array<ArticleSummary>
    return { articles }
  },
  component: Articles,
})

function Articles() {
  const { articles } = Route.useLoaderData()
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return articles.filter((article) => {
      const matchesSearch =
        !normalizedQuery ||
        article.title?.toLowerCase().includes(normalizedQuery) ||
        article.author?.toLowerCase().includes(normalizedQuery)

      const matchesCategory =
        !activeCategory || article.category === activeCategory

      return matchesSearch && matchesCategory
    })
  }, [articles, query, activeCategory])

  return (
    <main className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8 animate-in fade-in duration-700">
      {/* Unified Header - Matching Archive/About structure */}
      <div className="w-full px-4 sm:px-6 pt-16 pb-12 text-left">
        <h1 className="display-title text-4xl sm:text-5xl font-extrabold text-[var(--sea-ink)] tracking-tight mb-2">
          All Articles
        </h1>
        <p className="text-[var(--sea-ink-soft)]">
          {filtered.length} articles found
        </p>
      </div>

      {/* Search Bar - Left Aligned */}
      <div className="relative w-full max-w-md mb-8 px-4 sm:px-6">
        <Search className="absolute left-7 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--sea-ink-soft)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title or author..."
          className="w-full h-11 pl-10 pr-10 rounded-xl border border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--lagoon)] transition"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-7 top-1/2 -translate-y-1/2 text-[var(--sea-ink-soft)] hover:text-[var(--sea-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* CATEGORY FILTERS */}
      <div className="mt-16 flex flex-wrap items-center gap-3 pb-6 border-b border-[var(--line)]">
        <button
          onClick={() => setActiveCategory(null)}
          className={`rounded-[10px] border-2 border-[var(--sea-ink)] px-6 py-2.5 text-sm font-bold transition-all whitespace-nowrap shadow-[4px_4px_0_var(--sea-ink)]
          ${
            !activeCategory
              ? 'bg-[var(--sea-ink)] text-white'
              : 'bg-[var(--paper-bg)] text-[var(--sea-ink)] hover:bg-[var(--paper-bg)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_var(--sea-ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none'
          }`}
        >
          All Stories
        </button>

        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`rounded-[10px] border-2 border-[var(--sea-ink)] px-6 py-2.5 text-sm font-bold transition-all whitespace-nowrap shadow-[4px_4px_0_var(--sea-ink)]
          ${
            activeCategory === cat
              ? 'bg-[var(--sea-ink)] text-white'
              : 'bg-[var(--paper-bg)] text-[var(--sea-ink)] hover:bg-[var(--paper-bg)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_var(--sea-ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none'
          }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-[var(--sea-ink)] text-lg font-bold mb-1">
            No articles found
          </p>
          <p className="text-[var(--sea-ink-soft)] text-sm">
            Try adjusting your search or category.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </main>
  )
}
