import { apiFetch, BASE_URL } from '#/lib/api'
import type { Issue } from '#/data/issues'
import type { RawArticle } from '#/lib/articles'
import type { AdminSiteStats, ModerationArticle, TagItem } from './types'

export function listModerationArticles(status = 'all') {
  const params = new URLSearchParams({ status })
  return apiFetch<Array<RawArticle>>(
    `/api/admin/articles?${params.toString()}`,
  ).then((articles) => articles.map(articleToModerationArticle))
}

export function deleteModerationArticle(slug: string) {
  return apiFetch<{ success: boolean }>(
    `/api/admin/articles/${encodeURIComponent(slug)}`,
    {
      method: 'DELETE',
    },
  )
}

export function getAdminSiteStats() {
  return apiFetch<AdminSiteStats>('/api/admin/stats')
}

export type ArticleRepublishInput = {
  title: string
  author: string
  description: string
  category: string
  coverImageId: number
  articleFile: File
}

export function republishModerationArticle(
  slug: string,
  input: ArticleRepublishInput,
) {
  const formData = new FormData()
  formData.set('title', input.title)
  formData.set('author', input.author)
  formData.set('description', input.description)
  formData.set('category', input.category)
  formData.set('cover_image_id', String(input.coverImageId))
  formData.set('article_file', input.articleFile)

  return formFetch<RawArticle>(
    `/api/admin/articles/${encodeURIComponent(slug)}`,
    {
      method: 'PUT',
      body: formData,
    },
  ).then(articleToModerationArticle)
}

export function uploadAdminArticleCoverImage(file: File) {
  const formData = new FormData()
  formData.set('image', file)

  return formFetch<{ mediaID: number; url: string }>('/api/media/images', {
    method: 'POST',
    body: formData,
  })
}

export type ArchiveUploadInput = {
  name: string
  date: string
  pdf: File
  coverImage: File
}

export async function uploadArchivePdf(input: ArchiveUploadInput) {
  const formData = new FormData()
  formData.set('name', input.name)
  formData.set('date', input.date)
  formData.set('pdf', input.pdf)
  formData.set('cover_image', input.coverImage)

  return formFetch<{ success: boolean; issue?: Issue }>('/api/admin/archive', {
    method: 'POST',
    body: formData,
  })
}

export function deleteArchivePdf(filename: string) {
  return formFetch<{ success: boolean }>(
    `/api/admin/archive/${encodeURIComponent(filename)}`,
    {
      method: 'DELETE',
    },
  )
}

export function articleTagsFromArticles(
  articles: Array<ModerationArticle>,
): Array<TagItem> {
  const tagCounts = new Map<string, number>()

  for (const article of articles) {
    const category = article.category.trim()

    if (!category) {
      continue
    }

    tagCounts.set(category, (tagCounts.get(category) ?? 0) + 1)
  }

  return Array.from(tagCounts, ([name, count]) => ({ name, count })).sort(
    (left, right) => left.name.localeCompare(right.name),
  )
}

function articleToModerationArticle(article: RawArticle): ModerationArticle {
  const authorName = article.author?.trim() || 'Unknown Author'
  const publishedAt = article.publishedAt ?? undefined
  const isPublished =
    publishedAt !== undefined && new Date(publishedAt).getTime() <= Date.now()
  const createdAt =
    article.createdAt ?? publishedAt ?? new Date(0).toISOString()
  const updatedAt = article.updatedAt ?? createdAt

  return {
    id: article.id,
    authorId: 0,
    author: {
      id: 0,
      username: authorName,
    },
    title: article.title?.trim() || 'Untitled Article',
    slug: article.slug,
    description: article.description?.trim() || '',
    category: article.category?.trim() || 'Uncategorized',
    contentMd: article.contentHtml ?? '',
    status: isPublished ? 'published' : 'unpublished',
    submittedAt: createdAt,
    publishedAt,
    showcased: article.showcased ?? false,
    createdAt,
    updatedAt,
    media: article.media?.flatMap((item) =>
      item.storageKey
        ? [
            {
              id: item.id ?? 0,
              storageKey: item.storageKey,
              altText: item.altText,
            },
          ]
        : [],
    ),
    coverImage: article.coverImage?.storageKey
      ? {
          id: article.coverImage.id ?? 0,
          storageKey: article.coverImage.storageKey,
          altText: article.coverImage.altText,
        }
      : undefined,
  }
}

function getToken(): string | null {
  if (typeof window === 'undefined') {
    return null
  }
  return localStorage.getItem('token')
}

async function formFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken()
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string' ? data.error : 'Request failed',
    )
  }

  return data as T
}
