import { apiFetch } from '#/lib/api'

export type ArticleReactionKind =
  | 'like'
  | 'thumbs_up'
  | 'thumbs_down'
  | 'heart'
  | 'speak_up'
  | 'celebrate'
  | 'fire'
  | 'thinking'

export type ArticleReactionOption = {
  kind: ArticleReactionKind
  emoji: string
  label: string
}

export type ArticleReactionSummary = {
  options: ArticleReactionOption[]
  counts: Array<{
    kind: ArticleReactionKind
    count: number
  }>
  userReactions?: ArticleReactionKind[]
}

export function fetchArticleReactions(slug: string) {
  return apiFetch<ArticleReactionSummary>(`/api/articles/${slug}/reactions`)
}

export function fetchOwnArticleReactions(slug: string) {
  return apiFetch<ArticleReactionSummary>(`/api/articles/${slug}/reactions/me`)
}

export function toggleArticleReaction(slug: string, kind: ArticleReactionKind) {
  return apiFetch<ArticleReactionSummary>(`/api/articles/${slug}/reactions`, {
    method: 'POST',
    body: JSON.stringify({ kind }),
  })
}
