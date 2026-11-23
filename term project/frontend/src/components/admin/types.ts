import type { ReactNode } from 'react'

export const ARTICLE_PREVIEW_LIMIT = 5
export const OVERLAY_PAGE_SIZE = 6

export type ArticleStatus =
  | 'draft'
  | 'pending_review'
  | 'rejected'
  | 'published'
  | 'unpublished'
  | 'archived'

export type ModerationArticle = {
  id: number
  authorId: number
  author?: {
    id: number
    username: string
    email?: string
    role?: string
  }
  title: string
  slug: string
  description: string
  category: string
  contentMd: string
  status: ArticleStatus
  submittedAt?: string
  reviewedAt?: string
  publishedAt?: string
  showcased: boolean
  createdAt: string
  updatedAt: string
  media?: Array<{
    id: number
    storageKey: string
    altText?: string
  }>
  coverImage?: {
    id: number
    storageKey: string
    altText?: string
  }
}

export type ArticleEditInput = {
  title: string
  author: string
  description: string
  category: string
  coverImageId: number
  coverImageUrl: string
  articleFile: File | null
}

export type ArticleItem = {
  title: string
  author: string
  date: string
  tags: Array<string>
  words?: string
  image: string
  imageAlt: string
  imagePosition: string
}

export type ArticleOverlayState = {
  title: string
  articles: Array<ModerationArticle>
}

export type SectionHeaderProps = {
  icon: ReactNode
  title: string
  summary?: string
  action?: ReactNode
}

export type TagItem = {
  name: string
  count: number
}

export type UserItem = {
  name: string
  role: string
  articles: number
}

export type SiteStat = {
  label: string
  value: string
  detail: string
}

export type AdminSiteStats = {
  publishedArticles: number
  userAccounts: number
  upcomingEvents: number
}

export type CalendarDay = {
  day: number
  event?: string
  type?: string
  today?: boolean
}

export type EventModerationItem = {
  name: string
  host: string
  date: string
  tags: Array<string>
  attendance: string
  image: string
  imageAlt: string
  imagePosition: string
}
