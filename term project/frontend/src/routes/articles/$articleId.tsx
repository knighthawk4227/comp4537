import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { ArrowLeft, Calendar, MessageCircle, User } from 'lucide-react'
import { BASE_URL } from '#/lib/api'
import { articleImageSrc, normalizeArticleDetail } from '#/lib/articles'
import { fetchArticleComments } from '#/lib/comments'
import type { ArticleComment } from '#/lib/comments'
import {
  fetchArticleReactions,
  fetchOwnArticleReactions,
  toggleArticleReaction,
  type ArticleReactionKind,
  type ArticleReactionSummary,
} from '#/lib/article-reactions'
import { ArticleDiscussion } from '#/components/articles/ArticleDiscussion'
import { TagBadge } from '#/components/ui/tag'
import { useAuth } from '#/context/AuthContext'

function prefixContentImageUrls(html: string) {
  return html.replaceAll('src="/uploads/', `src="${BASE_URL}/uploads/`)
}

export const Route = createFileRoute('/articles/$articleId')({
  loader: async ({ params }) => {
    const [articleRes, comments] = await Promise.all([
      fetch(`${BASE_URL}/api/articles/${params.articleId}`),
      fetchArticleComments(params.articleId).catch(
        () => [] as ArticleComment[],
      ),
    ])

    if (!articleRes.ok) {
      throw new Error('Article not found')
    }
    const article = normalizeArticleDetail(await articleRes.json())
    return { article, comments }
  },
  component: ArticleView,
})

function ArticleView() {
  const { article, comments } = Route.useLoaderData()
  const { articleId } = Route.useParams()

  const formattedDate = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Recently'

  const heroImage = articleImageSrc(article)

  return (
    <div className="min-h-screen bg-white">
      <div className="border-b border-border bg-header-bg/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center">
          <Link
            to="/articles"
            className="inline-flex items-center gap-2 text-sm font-medium text-sea-ink-soft hover:text-sea-ink transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Articles
          </Link>
        </div>
      </div>

      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <header className="mb-10 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-sm font-medium text-sea-ink-soft mb-6">
            {article.category ? (
              <TagBadge caps>{article.category}</TagBadge>
            ) : null}
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {formattedDate}
            </span>
            <span className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              {article.author}
            </span>
          </div>

          <h1 className="display-title text-3xl sm:text-5xl font-bold text-sea-ink leading-tight mb-4">
            {article.title}
          </h1>

          {article.description ? (
            <p className="text-lg sm:text-xl text-sea-ink-soft leading-relaxed max-w-2xl">
              {article.description}
            </p>
          ) : null}
        </header>

        {heroImage ? (
          <figure className="mb-12">
            <div className="aspect-video w-full overflow-hidden rounded-2xl border border-border bg-slate-100">
              <img
                src={heroImage}
                alt={article.coverImage?.altText || article.title}
                className="w-full h-full object-cover"
              />
            </div>
          </figure>
        ) : null}

        <ArticleReactionBar articleSlug={articleId} />

        <div
          className="prose prose-lg sm:prose-xl prose-slate max-w-none text-sea-ink"
          dangerouslySetInnerHTML={{
            __html: prefixContentImageUrls(article.contentHtml),
          }}
        />

        <ArticleDiscussion
          articleSlug={articleId}
          commentsLocked={article.commentsLocked}
          initialComments={comments}
        />
      </article>
    </div>
  )
}

function ArticleReactionBar({ articleSlug }: { articleSlug: string }) {
  const { token } = useAuth()
  const [summary, setSummary] = useState<ArticleReactionSummary | null>(null)
  const [pendingKind, setPendingKind] = useState<ArticleReactionKind | null>(
    null,
  )
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const nextSummary = token
          ? await fetchOwnArticleReactions(articleSlug)
          : await fetchArticleReactions(articleSlug)
        if (!cancelled) {
          setSummary(nextSummary)
        }
      } catch {
        if (!cancelled) {
          setError('Could not load reactions.')
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [articleSlug, token])

  const toggleReaction = async (kind: ArticleReactionKind) => {
    if (!token || pendingKind) {
      return
    }

    setPendingKind(kind)
    setError(null)
    try {
      const nextSummary = await toggleArticleReaction(articleSlug, kind)
      setSummary(nextSummary)
    } catch {
      setError('Could not update reaction.')
    } finally {
      setPendingKind(null)
    }
  }

  const countByKind = new Map(
    (summary?.counts ?? []).map((entry) => [entry.kind, entry.count]),
  )
  const selected = new Set(summary?.userReactions ?? [])

  return (
    <section className="mb-10 rounded-2xl border border-border bg-slate-50/80 px-4 py-4 sm:px-5">
      <div className="flex items-center gap-2 text-sm font-medium text-sea-ink-soft mb-3">
        <MessageCircle className="h-4 w-4" />
        Reader reactions
      </div>

      <div className="flex flex-wrap gap-2">
        {(summary?.options ?? []).map((option) => {
          const isSelected = selected.has(option.kind)
          return (
            <button
              key={option.kind}
              type="button"
              onClick={() => toggleReaction(option.kind)}
              disabled={!token || pendingKind !== null}
              className={[
                'inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition-colors',
                isSelected
                  ? 'border-sea-ink bg-sea-ink text-white'
                  : 'border-border bg-white text-sea-ink hover:border-sea-ink-soft',
                !token ? 'cursor-not-allowed opacity-70' : '',
              ].join(' ')}
              aria-pressed={isSelected}
              title={token ? option.label : 'Log in to react'}
            >
              <span>{option.emoji}</span>
              <span>{countByKind.get(option.kind) ?? 0}</span>
            </button>
          )
        })}
      </div>

      {token ? null : (
        <p className="mt-3 text-sm text-sea-ink-soft">
          Log in to add reactions.
        </p>
      )}

      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
    </section>
  )
}
