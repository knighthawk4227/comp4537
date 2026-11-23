import { BASE_URL } from '#/lib/api'
import type { ModerationArticle } from './types'

const statusLabels: Record<ModerationArticle['status'], string> = {
  draft: 'Draft',
  pending_review: 'Pending',
  rejected: 'Rejected',
  published: 'Published',
  unpublished: 'Unpublished',
  archived: 'Unpublished',
}

export function articleStatusLabel(status: ModerationArticle['status']) {
  return statusLabels[status]
}

export function articleAuthor(article: ModerationArticle) {
  return article.author?.username ?? `Author #${article.authorId}`
}

export function articleTags(article: ModerationArticle) {
  return [
    ...(article.showcased ? ['FEATURED'] : []),
    articleStatusLabel(article.status),
    ...(article.category ? [article.category] : []),
  ]
}

export function articleDate(article: ModerationArticle) {
  const value = article.submittedAt ?? article.publishedAt ?? article.updatedAt
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'No date'
  }

  const month = date.toLocaleString('en-US', { month: 'short' })
  const day = String(date.getDate()).padStart(2, '0')
  return `${month}/${day}/${date.getFullYear()}`
}

export function articleWordCount(article: ModerationArticle) {
  const text = articlePlainText(article.contentMd)
  const count = text ? text.split(/\s+/).length : 0
  return `${count.toLocaleString()} words`
}

export function articleImage(article: ModerationArticle) {
  const media = article.coverImage ?? article.media?.[0]

  if (!media?.storageKey) {
    return {
      src: '/recent.jpg',
      alt: article.title,
      position: '50% 45%',
    }
  }

  return {
    src: `${BASE_URL}/uploads/images/${media.storageKey}`,
    alt: media.altText || article.title,
    position: '50% 45%',
  }
}

export function articlePlainText(content: string) {
  const trimmed = content.trim()
  if (!trimmed) {
    return ''
  }

  try {
    const parsed = JSON.parse(trimmed)
    if (Array.isArray(parsed?.blocks)) {
      return parsed.blocks
        .map((block: { data?: { text?: string; items?: Array<string> } }) => {
          const items = block.data?.items?.join(' ')
          return block.data?.text ?? items ?? ''
        })
        .join(' ')
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    }
  } catch {
    // Fall through to plain text cleanup.
  }

  return trimmed
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
