import { apiFetch } from '#/lib/api'

export type CommentAuthor = {
  id: number
  username: string
}

export type ArticleComment = {
  id: number
  articleId: number
  authorId: number
  parentId?: number
  content: string
  createdAt: string
  updatedAt: string
  author: CommentAuthor
  replies?: ArticleComment[]
}

export async function fetchArticleComments(slug: string) {
  return apiFetch<ArticleComment[]>(`/api/articles/${slug}/comments`)
}

export async function createArticleComment(slug: string, content: string) {
  return apiFetch<ArticleComment>(`/api/articles/${slug}/comments`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  })
}

export async function createCommentReply(commentId: number, content: string) {
  return apiFetch<ArticleComment>(`/api/comments/${commentId}/replies`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  })
}

export async function deleteComment(commentId: number) {
  return apiFetch<{ success: boolean }>(`/api/comments/${commentId}`, {
    method: 'DELETE',
  })
}
