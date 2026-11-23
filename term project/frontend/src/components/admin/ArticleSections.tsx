import { Button } from '#/components/ui/button'
import { Link } from '@tanstack/react-router'
import { MdOutlinePendingActions } from 'react-icons/md'
import {
  articleAuthor,
  articleDate,
  articleImage,
  articleTags,
  articleWordCount,
} from './articleFormat'
import { ArticleActions, CardImage, SectionHeader, TagChips } from './shared'
import type { ModerationArticle } from './types'

export function PendingArticlesSection({
  articles,
  isLoading,
  actionPendingSlug,
  onViewAll,
  onViewArticle,
  onEditArticle,
  onDeleteArticle,
}: {
  articles: Array<ModerationArticle>
  isLoading: boolean
  actionPendingSlug: string | null
  onViewAll: () => void
  onViewArticle: (article: ModerationArticle) => void
  onEditArticle: (article: ModerationArticle) => void
  onDeleteArticle: (article: ModerationArticle) => void
}) {
  return (
    <section className="admin-panel rounded-2xl p-5 sm:p-6 lg:col-span-12">
      <SectionHeader
        icon={<MdOutlinePendingActions />}
        title="Manage article"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onViewAll}
              className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
            >
              View all
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
            >
              <Link to="/admin/publish">Publish article</Link>
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] p-8 text-center text-sm font-bold text-[var(--sea-ink-soft)]">
          Loading articles from database...
        </div>
      ) : articles.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {articles.map((article) => {
            const image = articleImage(article)

            return (
              <article
                key={article.id}
                className="group admin-tile flex min-w-0 flex-col rounded-xl border border-[var(--line)] p-4 transition-transform hover:-translate-y-0.5"
              >
                <div className="grid flex-1 gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
                  <Link
                    to="/articles/$articleId"
                    params={{ articleId: article.slug }}
                    className="block no-underline"
                  >
                    <CardImage
                      src={image.src}
                      alt={image.alt}
                      position={image.position}
                      className="h-36 max-h-36 sm:h-36"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-col justify-center">
                    <Link
                      to="/articles/$articleId"
                      params={{ articleId: article.slug }}
                      className="no-underline"
                    >
                      <h3 className="m-0 text-base font-extrabold leading-6 text-[var(--sea-ink)] text-wrap hover:text-[var(--eco-green)]">
                        {article.title}
                      </h3>
                    </Link>
                    <p className="m-0 mt-2 text-sm leading-6 text-[var(--sea-ink-soft)]">
                      {articleAuthor(article)} · {articleWordCount(article)} ·
                      Submitted {articleDate(article)}
                    </p>
                    <TagChips
                      tagNames={articleTags(article)}
                      className="mt-3"
                    />
                  </div>
                </div>
                <div className="mt-4 border-t border-[var(--line)] pt-3">
                  <ArticleActions
                    article={article}
                    hideView
                    busy={actionPendingSlug === article.slug}
                    onView={onViewArticle}
                    onEdit={onEditArticle}
                    onDelete={onDeleteArticle}
                  />
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--line)] p-8 text-center">
          <p className="m-0 text-sm font-bold text-[var(--sea-ink)]">
            No articles found.
          </p>
          <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
            New drafts and submitted articles will appear here.
          </p>
        </div>
      )}
    </section>
  )
}
