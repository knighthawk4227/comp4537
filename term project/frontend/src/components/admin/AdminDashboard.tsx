import { useEffect, useState } from 'react'
import { ArticleDetailOverlay, ArticleOverlay } from './ArticleOverlay'
import { PendingArticlesSection } from './ArticleSections'
// import { CalendarSection } from './CalendarSection'
import { EventManagementSection } from './EventManagementSection'
import { clearIssuesCache, getIssues } from '#/lib/issues'
import type { Issue } from '#/data/issues'
import {
  articleTagsFromArticles,
  deleteArchivePdf,
  deleteModerationArticle,
  getAdminSiteStats,
  listModerationArticles,
  republishModerationArticle,
  uploadArchivePdf,
} from './api'
import {
  ArchiveManagementSection,
  LiveStreamManagementSection,
  SiteStatisticsSection,
  TagManagerSection,
  UserAccountsSection,
} from './ManagementSections'
import type { ArchiveUploadInput } from './api'
import type {
  ArticleEditInput,
  ArticleOverlayState,
  AdminSiteStats,
  ModerationArticle,
  TagItem,
} from './types'
import { isAdmin } from '#/lib/admin'

export function AdminDashboard() {
  if (!isAdmin()) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="mb-2 text-2xl font-bold text-red-600">Access denied</h1>
        <p>You must be an admin to publish articles.</p>
      </div>
    )
  }

  const [articles, setArticles] = useState<Array<ModerationArticle>>([])
  const [tags, setTags] = useState<Array<TagItem>>([])
  const [siteStats, setSiteStats] = useState<AdminSiteStats | null>(null)
  const [archiveIssues, setArchiveIssues] = useState<Array<Issue>>([])
  const [areArticlesLoading, setAreArticlesLoading] = useState(true)
  const [areTagsLoading, setAreTagsLoading] = useState(true)
  const [areSiteStatsLoading, setAreSiteStatsLoading] = useState(true)
  const [areArchivesLoading, setAreArchivesLoading] = useState(true)
  const [articleError, setArticleError] = useState('')
  const [tagError, setTagError] = useState('')
  const [siteStatsError, setSiteStatsError] = useState('')
  const [archiveError, setArchiveError] = useState('')
  const [actionPendingSlug, setActionPendingSlug] = useState<string | null>(
    null,
  )
  const [archiveActionPendingFilename, setArchiveActionPendingFilename] =
    useState<string | null>(null)
  const [articleOverlay, setArticleOverlay] =
    useState<ArticleOverlayState | null>(null)
  const [selectedArticle, setSelectedArticle] =
    useState<ModerationArticle | null>(null)
  const [selectedMode, setSelectedMode] = useState<'view' | 'edit'>('view')
  const showAccountAndTagManagement =
    import.meta.env.VITE_SHOW_ACCOUNT_AND_TAG_MANAGEMENT === 'true'

  useEffect(() => {
    void loadArticleData()
    void loadSiteStats()
    void loadArchiveData()
  }, [])

  async function loadArticleData() {
    setAreArticlesLoading(true)
    setAreTagsLoading(true)
    setArticleError('')
    setTagError('')

    try {
      const articleData = await listModerationArticles('all')
      setArticles(articleData)
      setTags(articleTagsFromArticles(articleData))
    } catch (err) {
      setArticles([])
      setTags([])
      setArticleError(
        err instanceof Error ? err.message : 'Could not load articles',
      )
      setTagError(err instanceof Error ? err.message : 'Could not load tags')
    } finally {
      setAreArticlesLoading(false)
      setAreTagsLoading(false)
    }
  }

  async function loadArchiveData() {
    setAreArchivesLoading(true)
    setArchiveError('')

    try {
      setArchiveIssues(await getIssues())
    } catch (err) {
      setArchiveIssues([])
      setArchiveError(
        err instanceof Error ? err.message : 'Could not load archives',
      )
    } finally {
      setAreArchivesLoading(false)
    }
  }

  async function loadSiteStats() {
    setAreSiteStatsLoading(true)
    setSiteStatsError('')

    try {
      setSiteStats(await getAdminSiteStats())
    } catch (err) {
      setSiteStats(null)
      setSiteStatsError(
        err instanceof Error ? err.message : 'Could not load site statistics',
      )
    } finally {
      setAreSiteStatsLoading(false)
    }
  }

  function openArticle(article: ModerationArticle, mode: 'view' | 'edit') {
    setSelectedArticle(article)
    setSelectedMode(mode)
    setArticleError('')
  }

  async function handleSaveArticle(
    slug: string,
    input: ArticleEditInput,
  ): Promise<ModerationArticle | null> {
    if (!input.articleFile) {
      setArticleError('Article file is required to republish.')
      return null
    }

    setActionPendingSlug(slug)

    try {
      const updatedArticle = await republishModerationArticle(slug, {
        title: input.title,
        author: input.author,
        description: input.description,
        category: input.category,
        coverImageId: input.coverImageId,
        articleFile: input.articleFile,
      })

      const nextArticles = articles.map((article) =>
        article.slug === slug ? updatedArticle : article,
      )
      setArticles(nextArticles)
      setTags(articleTagsFromArticles(nextArticles))
      setSelectedArticle(updatedArticle)
      await loadSiteStats()
      setArticleError('')
      return updatedArticle
    } catch (err) {
      setArticleError(
        err instanceof Error ? err.message : 'Could not update article',
      )
      return null
    } finally {
      setActionPendingSlug(null)
    }
  }

  async function handleDeleteArticle(article: ModerationArticle) {
    const confirmed =
      typeof window === 'undefined' ||
      window.confirm(`Delete "${article.title}"? This cannot be undone.`)

    if (!confirmed) {
      return
    }

    setActionPendingSlug(article.slug)
    setArticleError('')

    try {
      await deleteModerationArticle(article.slug)

      const nextArticles = articles.filter(
        (currentArticle) => currentArticle.slug !== article.slug,
      )
      setArticles(nextArticles)
      setTags(articleTagsFromArticles(nextArticles))

      setSelectedArticle((currentArticle) =>
        currentArticle?.slug === article.slug ? null : currentArticle,
      )
      await loadSiteStats()
    } catch (err) {
      setArticleError(
        err instanceof Error ? err.message : 'Could not delete article',
      )
    } finally {
      setActionPendingSlug(null)
    }
  }

  async function handleUploadArchive(input: ArchiveUploadInput) {
    setArchiveError('')
    await uploadArchivePdf(input)
    clearIssuesCache()
    await loadArchiveData()
  }

  async function handleDeleteArchive(issue: Issue) {
    const confirmed =
      typeof window === 'undefined' ||
      window.confirm(
        `Delete "Common Ground ${issue.num}"? This cannot be undone.`,
      )

    if (!confirmed) {
      return
    }

    setArchiveActionPendingFilename(issue.filename)
    setArchiveError('')

    try {
      await deleteArchivePdf(issue.filename)
      clearIssuesCache()
      await loadArchiveData()
    } catch (err) {
      setArchiveError(
        err instanceof Error ? err.message : 'Could not delete archive',
      )
    } finally {
      setArchiveActionPendingFilename(null)
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8 animate-in fade-in duration-700">
      <section className="rise-in mb-8 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 sm:gap-6 lg:items-end">
        <div className="min-w-0">
          <h1 className="display-title m-0 max-w-3xl text-4xl font-bold leading-[1.04] text-[var(--sea-ink)] sm:text-5xl">
            Common Ground Admin
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-8 text-[var(--sea-ink-soft)]">
            Review submissions, manage publishing queues, and keep community
            events current from one editorial workspace.
          </p>
        </div>

        {/* CalendarSection disabled for now. */}
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        <SiteStatisticsSection
          stats={siteStats}
          isLoading={areSiteStatsLoading}
          error={siteStatsError}
        />
        <PendingArticlesSection
          articles={articles}
          isLoading={areArticlesLoading}
          actionPendingSlug={actionPendingSlug}
          onViewAll={() =>
            setArticleOverlay({
              title: 'Manage articles',
              articles,
            })
          }
          onViewArticle={(article) => openArticle(article, 'view')}
          onEditArticle={(article) => openArticle(article, 'edit')}
          onDeleteArticle={(article) => void handleDeleteArticle(article)}
        />
        {articleError ? (
          <div className="lg:col-span-12 rounded-xl border border-[color-mix(in_oklab,var(--cg-accent)_28%,var(--line))] bg-[color-mix(in_oklab,var(--cg-accent)_8%,var(--header-bg))] px-4 py-3 text-sm font-bold text-[var(--cg-accent)]">
            {articleError}
          </div>
        ) : null}
        {/* Disabled for now; set showAccountAndTagManagement to true to restore. */}
        {showAccountAndTagManagement ? (
          <>
            <TagManagerSection
              tags={tags}
              isLoading={areTagsLoading}
              error={tagError}
            />
            <UserAccountsSection />
          </>
        ) : null}
        <LiveStreamManagementSection />
        <ArchiveManagementSection
          issues={archiveIssues}
          isLoading={areArchivesLoading}
          error={archiveError}
          actionPendingFilename={archiveActionPendingFilename}
          onUploadArchive={handleUploadArchive}
          onDeleteArchive={(issue) => void handleDeleteArchive(issue)}
        />
        <EventManagementSection />
      </div>

      {articleOverlay ? (
        <ArticleOverlay
          title={articleOverlay.title}
          articles={articles}
          actionPendingSlug={actionPendingSlug}
          onClose={() => setArticleOverlay(null)}
          onViewArticle={(article) => openArticle(article, 'view')}
          onEditArticle={(article) => openArticle(article, 'edit')}
          onDeleteArticle={(article) => void handleDeleteArticle(article)}
        />
      ) : null}

      {selectedArticle ? (
        <ArticleDetailOverlay
          article={selectedArticle}
          mode={selectedMode}
          onClose={() => setSelectedArticle(null)}
          onSave={handleSaveArticle}
          onEdit={(article) => openArticle(article, 'edit')}
          onDelete={(article) => void handleDeleteArticle(article)}
        />
      ) : null}
    </main>
  )
}
