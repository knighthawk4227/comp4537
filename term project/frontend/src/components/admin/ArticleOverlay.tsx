import { useEffect, useMemo, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { CATEGORIES } from '#/data/categories'
import {
  MdCheck,
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdSearch,
  MdTune,
} from 'react-icons/md'
import { FileText, ImagePlus, Loader2 } from 'lucide-react'
import {
  articleAuthor,
  articleDate,
  articleImage,
  articlePlainText,
  articleTags,
  articleWordCount,
} from './articleFormat'
import {
  ArticleActions,
  CardImage,
  TagChips,
  useBodyScrollLock,
} from './shared'
import type {
  ArticleEditInput,
  ModerationArticle,
  ArticleOverlayState,
} from './types'
import { OVERLAY_PAGE_SIZE } from './types'
import { uploadAdminArticleCoverImage } from './api'

const ARTICLE_FILE_ACCEPT =
  '.docx,.rtf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/rtf,text/rtf'

const ARTICLE_FILE_TYPES = [
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/rtf',
  'text/rtf',
]

const ARTICLE_FILE_EXTENSIONS = ['.docx', '.rtf']

function isArticleDocument(file: File) {
  const fileName = file.name.toLowerCase()
  const hasAllowedType = ARTICLE_FILE_TYPES.includes(file.type)
  const hasAllowedExtension = ARTICLE_FILE_EXTENSIONS.some((extension) =>
    fileName.endsWith(extension),
  )

  return hasAllowedType || hasAllowedExtension
}

function currentCoverImageUrl(article: ModerationArticle) {
  return article.coverImage?.storageKey ? articleImage(article).src : ''
}

export function ArticleOverlay({
  title,
  articles,
  actionPendingSlug,
  onClose,
  onViewArticle,
  onEditArticle,
  onDeleteArticle,
}: ArticleOverlayState & {
  actionPendingSlug: string | null
  onClose: () => void
  onViewArticle: (article: ModerationArticle) => void
  onEditArticle: (article: ModerationArticle) => void
  onDeleteArticle: (article: ModerationArticle) => void
}) {
  useBodyScrollLock()

  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [selectedTag, setSelectedTag] = useState('All')
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const normalizedQuery = query.trim().toLowerCase()
  const tagOptions = useMemo(
    () => [
      'All',
      ...Array.from(
        new Set(articles.flatMap((article) => articleTags(article))),
      ),
    ],
    [articles],
  )

  const filteredArticles = useMemo(() => {
    const articleMatchesTag = (article: ModerationArticle) =>
      selectedTag === 'All' || articleTags(article).includes(selectedTag)

    return articles.filter(
      (article) =>
        articleMatchesTag(article) &&
        (!normalizedQuery ||
          [
            article.title,
            articleAuthor(article),
            articleTags(article).join(' '),
            articleDate(article),
          ]
            .join(' ')
            .toLowerCase()
            .includes(normalizedQuery)),
    )
  }, [articles, normalizedQuery, selectedTag])

  const pageCount = Math.max(
    1,
    Math.ceil(filteredArticles.length / OVERLAY_PAGE_SIZE),
  )
  const activePage = Math.min(page, pageCount)
  const pageStart = (activePage - 1) * OVERLAY_PAGE_SIZE
  const visibleArticles = filteredArticles.slice(
    pageStart,
    pageStart + OVERLAY_PAGE_SIZE,
  )

  function handleQueryChange(event: ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value)
    setPage(1)
  }

  function handleTagFilter(tag: string) {
    setSelectedTag(tag)
    setIsFilterOpen(false)
    setPage(1)
  }

  if (typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[rgba(12,24,22,0.62)] p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex h-full max-h-[calc(100dvh-1.5rem)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg-base)] shadow-2xl sm:max-h-[calc(100dvh-3rem)]">
        <div className="shrink-0 border-b border-[var(--line)] bg-[var(--header-bg)] px-4 py-4 sm:px-6">
          <div className="grid gap-4 md:grid-cols-[1fr_minmax(21rem,36rem)_auto] md:items-center">
            <div>
              <h2 className="m-0 text-2xl font-extrabold tracking-tight text-[var(--sea-ink)]">
                {title}
              </h2>
            </div>

            <div className="relative flex w-full items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-xl text-[var(--sea-ink-soft)]" />
                <input
                  type="search"
                  value={query}
                  onChange={handleQueryChange}
                  placeholder="Search based on title, author, or tags..."
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--header-bg)] py-2 pl-10 pr-4 text-sm text-[var(--sea-ink)] outline-none transition-colors placeholder:text-[var(--sea-ink-soft)] focus:border-[var(--sea-ink)]"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsFilterOpen((isOpen) => !isOpen)}
                className={`flex h-10 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold transition-colors ${
                  isFilterOpen || selectedTag !== 'All'
                    ? 'border-[var(--sea-ink)] bg-[var(--sea-ink)] text-white'
                    : 'border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]'
                }`}
                aria-expanded={isFilterOpen}
              >
                <MdTune className="text-lg" />
                <span className="hidden sm:inline">
                  {selectedTag === 'All' ? 'Filter' : selectedTag}
                </span>
              </button>

              {isFilterOpen ? (
                <div className="animate-drop-in absolute right-0 top-12 z-20 w-52 rounded-xl border border-[var(--line)] bg-[var(--header-bg)] p-2 shadow-xl">
                  <p className="mb-2 px-3 text-xs font-bold uppercase tracking-wider text-[var(--sea-ink-soft)]">
                    Categories
                  </p>
                  <div className="flex flex-col gap-1">
                    {tagOptions.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleTagFilter(tag)}
                        className="flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold text-[var(--sea-ink)] transition-colors hover:bg-[var(--link-bg-hover)]"
                      >
                        {tag}
                        {selectedTag === tag ? (
                          <MdCheck className="text-lg" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="justify-self-end rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
            >
              <MdClose />
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {/* <div className="h-full overflow-y-auto rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3"> */}
          {visibleArticles.length ? (
            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 xl:grid-cols-2">
              {visibleArticles.map((article) => {
                const image = articleImage(article)

                return (
                  <article
                    key={article.id}
                    className="group admin-tile flex w-full max-w-[34rem] flex-col rounded-xl border border-[var(--line)] p-4 transition-transform hover:-translate-y-0.5 xl:justify-self-center"
                  >
                    <Link
                      to="/articles/$articleId"
                      params={{ articleId: article.slug }}
                      className="block no-underline"
                    >
                      <CardImage
                        src={image.src}
                        alt={image.alt}
                        position={image.position}
                        className="h-32"
                      />
                    </Link>
                    <div className="min-w-0 flex-1 pt-3">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <Link
                          to="/articles/$articleId"
                          params={{ articleId: article.slug }}
                          className="no-underline"
                        >
                          <h3 className="m-0 text-base font-extrabold leading-6 text-[var(--sea-ink)] text-wrap hover:text-[var(--eco-green)]">
                            {article.title}
                          </h3>
                        </Link>
                        <TagChips tagNames={articleTags(article)} />
                      </div>
                      <p className="m-0 text-sm leading-6 text-[var(--sea-ink-soft)]">
                        {articleAuthor(article)} · {articleWordCount(article)} ·{' '}
                        {articleDate(article)}
                      </p>
                    </div>
                    <div className="mt-3 border-t border-[var(--line)] pt-3">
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
            <div className="p-8 text-center">
              <p className="m-0 text-sm font-bold text-[var(--sea-ink)]">
                No articles match that search.
              </p>
              <p className="m-0 mt-1 text-sm text-[var(--sea-ink-soft)]">
                Try a title, author, or tag.
              </p>
            </div>
          )}
          {/* </div> */}
        </div>

        <div className="flex shrink-0 flex-col gap-3 border-t border-[var(--line)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="m-0 text-sm font-semibold text-[var(--sea-ink-soft)]">
            Showing {visibleArticles.length ? pageStart + 1 : 0}-
            {pageStart + visibleArticles.length} of {filteredArticles.length}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={activePage === 1}
              onClick={() => setPage((currentPage) => currentPage - 1)}
              className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
            >
              <MdChevronLeft />
              Previous
            </Button>
            <span className="min-w-20 text-center text-sm font-bold text-[var(--sea-ink)]">
              {activePage} / {pageCount}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={activePage === pageCount}
              onClick={() => setPage((currentPage) => currentPage + 1)}
              className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
            >
              Next
              <MdChevronRight />
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function ArticleDetailOverlay({
  article,
  mode,
  onClose,
  onSave,
  onEdit,
  onDelete,
}: {
  article: ModerationArticle
  mode: 'view' | 'edit'
  onClose: () => void
  onSave: (
    slug: string,
    input: ArticleEditInput,
  ) => Promise<ModerationArticle | null>
  onEdit: (article: ModerationArticle) => void
  onDelete: (article: ModerationArticle) => void
}) {
  useBodyScrollLock()

  const [form, setForm] = useState<ArticleEditInput>(() => ({
    title: article.title,
    author: articleAuthor(article),
    description: article.description,
    category: article.category,
    coverImageId: article.coverImage?.id ?? 0,
    coverImageUrl: currentCoverImageUrl(article),
    articleFile: null,
  }))
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isCoverUploading, setIsCoverUploading] = useState(false)
  const image = articleImage(article)

  useEffect(() => {
    setForm({
      title: article.title,
      author: articleAuthor(article),
      description: article.description,
      category: article.category,
      coverImageId: article.coverImage?.id ?? 0,
      coverImageUrl: currentCoverImageUrl(article),
      articleFile: null,
    })
    setError('')
    setIsCoverUploading(false)
  }, [article])

  async function handleCoverImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    setIsCoverUploading(true)
    setError('')

    try {
      const uploaded = await uploadAdminArticleCoverImage(file)
      setForm((current) => ({
        ...current,
        coverImageId: uploaded.mediaID,
        coverImageUrl: uploaded.url,
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload image')
    } finally {
      setIsCoverUploading(false)
      event.target.value = ''
    }
  }

  function handleArticleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null

    if (!file) {
      setForm((current) => ({ ...current, articleFile: null }))
      return
    }

    if (!isArticleDocument(file)) {
      setForm((current) => ({ ...current, articleFile: null }))
      setError('Only .docx and .rtf files are accepted.')
      event.target.value = ''
      return
    }

    setError('')
    setForm((current) => ({ ...current, articleFile: file }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (
      !form.title.trim() ||
      !form.author.trim() ||
      !form.description.trim() ||
      !form.category ||
      !form.coverImageUrl ||
      !form.articleFile
    ) {
      setError(
        'Title, author, description, category, cover image, and article file are required.',
      )
      return
    }

    setIsSaving(true)
    const updatedArticle = await onSave(article.slug, {
      ...form,
      title: form.title.trim(),
      author: form.author.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
    })
    setIsSaving(false)

    if (updatedArticle) {
      onClose()
    } else {
      setError('Could not save article changes.')
    }
  }

  if (typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-[rgba(12,24,22,0.62)] p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'edit' ? `Update ${article.title}` : article.title}
    >
      <div
        className={`flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg-base)] shadow-2xl sm:max-h-[calc(100dvh-3rem)] ${
          mode === 'edit' ? 'max-w-[44.8rem]' : 'max-w-4xl'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--line)] bg-[var(--header-bg)] px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="m-0 text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--cg-accent)]">
              {mode === 'edit' ? 'Update article' : 'Article preview'}
            </p>
            <h2 className="m-0 mt-1 truncate text-2xl font-extrabold tracking-tight text-[var(--sea-ink)]">
              {article.title}
            </h2>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close article"
            className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
          >
            <MdClose />
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {mode === 'edit' ? (
            <form className="grid gap-4" onSubmit={handleSubmit}>
              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--sea-ink)]">
                  Cover Image
                </label>

                {form.coverImageUrl ? (
                  <div className="relative mb-2 h-32 w-1/3 overflow-hidden rounded-xl border border-[var(--line)] sm:h-55">
                    <img
                      src={form.coverImageUrl}
                      alt="Cover"
                      className="h-full w-full object-cover"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          coverImageId: 0,
                          coverImageUrl: '',
                        }))
                      }
                      className="absolute right-3 top-3 rounded-lg border border-[var(--line)] bg-[var(--header-bg)]/90 px-3 py-1.5 text-xs font-medium text-[var(--sea-ink)] backdrop-blur-sm transition hover:bg-[var(--link-bg-hover)]"
                    >
                      Change cover
                    </button>
                  </div>
                ) : (
                  <label className="flex h-32 w-1/3 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--line)] transition hover:bg-[var(--link-bg-hover)] sm:h-55">
                    {isCoverUploading ? (
                      <Loader2 className="h-6 w-6 animate-spin text-[var(--sea-ink-soft)]" />
                    ) : (
                      <>
                        <ImagePlus className="h-8 w-8 text-[var(--sea-ink-soft)]" />
                        <span className="text-sm text-[var(--sea-ink-soft)]">
                          Click to upload cover image
                        </span>
                      </>
                    )}

                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleCoverImageUpload}
                    />
                  </label>
                )}
              </div>

              <div>
                <Input
                  placeholder="Article title..."
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  className="rounded-none border-0 border-b border-[var(--line)] bg-transparent px-0 py-3 font-serif text-2xl font-bold text-[var(--sea-ink)] placeholder:text-[var(--sea-ink-soft)]/50 focus-visible:ring-0"
                />
              </div>

              <div>
                <Input
                  placeholder="Author name..."
                  value={form.author}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      author: event.target.value,
                    }))
                  }
                  className="rounded-none border-0 border-b border-[var(--line)] bg-transparent px-0 py-2 text-lg text-[var(--sea-ink)] placeholder:text-[var(--sea-ink-soft)]/40 focus-visible:ring-0"
                />
              </div>

              <div>
                <Input
                  placeholder="A brief subtitle or description..."
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  className="rounded-none border-0 border-b border-[var(--line)] bg-transparent px-0 py-2 text-lg text-[var(--sea-ink-soft)] placeholder:text-[var(--sea-ink-soft)]/40 focus-visible:ring-0"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-[var(--sea-ink)]">
                  Category
                </label>

                <Select
                  value={form.category}
                  onValueChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      category: value,
                    }))
                  }
                >
                  <SelectTrigger className="rounded-xl border-[var(--line)] bg-transparent text-[var(--sea-ink)]">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>

                  <SelectContent>
                    {CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <label className="grid gap-2 text-sm font-bold text-[var(--sea-ink)]">
                Article file
                <div className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-[var(--line)] p-6 text-center transition hover:bg-[var(--link-bg-hover)]">
                  <FileText className="h-8 w-8 text-[var(--sea-ink-soft)]" />
                  <div>
                    <p className="m-0 text-sm font-semibold text-[var(--sea-ink)]">
                      {form.articleFile
                        ? form.articleFile.name
                        : 'Upload .docx or .rtf file'}
                    </p>
                    <p className="m-0 mt-1 text-xs font-medium text-[var(--sea-ink-soft)]">
                      Required. This will overwrite the current article body.
                    </p>
                  </div>
                  <input
                    type="file"
                    accept={ARTICLE_FILE_ACCEPT}
                    className="hidden"
                    onChange={handleArticleFileChange}
                  />
                </div>
              </label>
              {error ? (
                <p className="m-0 text-sm font-bold text-[var(--cg-accent)]">
                  {error}
                </p>
              ) : null}
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--line)] pt-4">
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-xl bg-[var(--sea-ink)] text-white hover:bg-[var(--lagoon-deep)]"
                >
                  {isSaving ? 'Updating...' : 'Update'}
                </Button>
              </div>
            </form>
          ) : (
            <div className="grid gap-5">
              <CardImage
                src={image.src}
                alt={image.alt}
                position={image.position}
                className="h-60"
              />
              <div>
                <TagChips tagNames={articleTags(article)} />
                <p className="m-0 mt-3 text-sm font-semibold text-[var(--sea-ink-soft)]">
                  {articleAuthor(article)} · {articleWordCount(article)} ·{' '}
                  {articleDate(article)}
                </p>
                {article.description ? (
                  <p className="m-0 mt-4 text-base leading-7 text-[var(--sea-ink-soft)]">
                    {article.description}
                  </p>
                ) : null}
              </div>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <pre className="m-0 whitespace-pre-wrap break-words font-serif text-sm leading-7 text-[var(--sea-ink)]">
                  {articlePlainText(article.contentMd)}
                </pre>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
                <ArticleActions
                  article={article}
                  hideView
                  onView={() => undefined}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
