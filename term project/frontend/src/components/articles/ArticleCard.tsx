import { Link } from '@tanstack/react-router'
import { TagBadge } from '#/components/ui/tag'
import { articleImageSrc, type ArticleSummary } from '#/lib/articles'

type ArticleCardProps = {
  article: ArticleSummary
}

export default function ArticleCard({ article }: ArticleCardProps) {
  const title = article.title || 'Untitled Article'
  const author = article.author || 'Unknown Author'
  const category = article.category || 'Uncategorized'
  const imageSrc = articleImageSrc(article)

  const date = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Recently'

  return (
    <article className="group relative flex cursor-pointer flex-col gap-6 rounded-2xl p-4 transition-colors hover:bg-[var(--link-bg-hover)] sm:flex-row">
      <Link
        to="/articles/$articleId"
        params={{ articleId: article.slug }}
        className="absolute inset-0 z-10"
      >
        <span className="sr-only">View Article: {title}</span>
      </Link>

      {/* Image Block (Left Side) */}
      <div className="w-full sm:w-48 aspect-video sm:aspect-square flex-shrink-0 overflow-hidden rounded-xl border border-[var(--line)]">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={article.coverImage?.altText || title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="h-full w-full bg-slate-100" />
        )}
      </div>

      <div className="flex flex-col justify-center">
        <TagBadge size="xs" caps className="mb-2 w-fit">
          {category}
        </TagBadge>

        <h3 className="mb-2 text-lg font-bold text-[var(--sea-ink)] group-hover:underline">
          {title}
        </h3>

        <p className="mb-3 line-clamp-2 text-sm text-[var(--sea-ink-soft)]">
          {article.description}
        </p>

        <div className="flex items-center gap-4 text-[10px] font-bold text-[var(--sea-ink-soft)]">
          <span>{author}</span>
          <span>•</span>
          <span>{date}</span>
        </div>
      </div>
    </article>
  )
}
