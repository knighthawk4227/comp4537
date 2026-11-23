import { BASE_URL } from '#/lib/api'

type RawArticleImage = {
  id?: number
  storageKey?: string
  altText?: string
}

export type RawArticle = {
  id: number
  title?: string | null
  description?: string
  category?: string
  slug: string
  publishedAt?: string | null
  author?: string | null
  contentHtml?: string | null
  commentsLocked?: boolean | null
  showcased?: boolean | null
  createdAt?: string | null
  updatedAt?: string | null
  coverImage?: RawArticleImage | null
  coverImageUrl?: string | null
  media?: RawArticleImage[] | null
}

export type ArticleImage = {
  storageKey?: string
  altText?: string
  url?: string
}

export type ArticleSummary = {
  id: number
  title: string
  description: string
  category: string
  slug: string
  publishedAt?: string
  author: string
  coverImage?: ArticleImage
}

export type ArticleDetail = ArticleSummary & {
  contentHtml: string
  commentsLocked: boolean
}

function normalizeAuthor(author: RawArticle['author']): string {
  return author?.trim() || 'Unknown Author'
}

function normalizeCoverImage(article: RawArticle): ArticleImage | undefined {
  if (article.coverImage?.storageKey) {
    return {
      storageKey: article.coverImage.storageKey,
      altText: article.coverImage.altText,
    }
  }

  if (article.media?.[0]?.storageKey) {
    return {
      storageKey: article.media[0].storageKey,
      altText: article.media[0].altText,
    }
  }

  if (article.coverImageUrl) {
    return { url: article.coverImageUrl }
  }

  return undefined
}

export function normalizeArticleSummary(article: RawArticle): ArticleSummary {
  return {
    id: article.id,
    title: article.title?.trim() || 'Untitled Article',
    description: article.description?.trim() || '',
    category: article.category?.trim() || 'Uncategorized',
    slug: article.slug,
    publishedAt: article.publishedAt ?? undefined,
    author: normalizeAuthor(article.author),
    coverImage: normalizeCoverImage(article),
  }
}

export function normalizeArticleDetail(article: RawArticle): ArticleDetail {
  return {
    ...normalizeArticleSummary(article),
    contentHtml: article.contentHtml ?? '',
    commentsLocked: article.commentsLocked ?? false,
  }
}

export function articleImageSrc(article: { coverImage?: ArticleImage }) {
  if (article.coverImage?.storageKey) {
    return `${BASE_URL}/uploads/images/${article.coverImage.storageKey}`
  }

  return article.coverImage?.url
}
