import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Loader2,
  MessageCircleMore,
  Reply,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { useAuth } from '#/context/AuthContext'
import {
  createArticleComment,
  createCommentReply,
  deleteComment,
  fetchArticleComments,
} from '#/lib/comments'
import type { ArticleComment } from '#/lib/comments'
import { cn } from '#/lib/utils'
import { Button } from '#/components/ui/button'
import { Textarea } from '#/components/ui/textarea'

type ArticleDiscussionProps = {
  articleSlug: string
  commentsLocked: boolean
  initialComments: ArticleComment[]
}

type ComposerProps = {
  disabled?: boolean
  isSubmitting?: boolean
  onSubmit: (content: string) => Promise<void>
  placeholder: string
  submitLabel: string
  cancelLabel?: string
  onCancel?: () => void
  autoFocus?: boolean
  compact?: boolean
}

type ActiveReplyTarget = {
  commentId: number
}

function formatCommentDate(dateString: string) {
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function CommentComposer({
  disabled = false,
  isSubmitting = false,
  onSubmit,
  placeholder,
  submitLabel,
  cancelLabel = 'Cancel',
  onCancel,
  autoFocus = false,
  compact = false,
}: ComposerProps) {
  const [content, setContent] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    const trimmed = content.trim()
    if (!trimmed) {
      setError('Write something before posting.')
      return
    }

    setError(null)

    try {
      await onSubmit(trimmed)
      setContent('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save comment')
    }
  }

  return (
    <div
      className={cn(
        'border-l-2 border-border pl-4',
        compact && 'ml-2 border-l border-border/80 pl-3',
      )}
    >
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={placeholder}
        className={cn(
          'min-h-28 resize-y rounded-md border-border/80 bg-transparent text-sea-ink placeholder:text-sea-ink-soft/70 shadow-none',
          compact && 'min-h-[5.5rem]',
        )}
        disabled={disabled || isSubmitting}
        autoFocus={autoFocus}
      />

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-sea-ink-soft">
          {error ? (
            <span className="text-cg-accent">{error}</span>
          ) : (
            'Keep it civil and add something useful.'
          )}
        </div>

        <div className="flex items-center gap-2">
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              onClick={onCancel}
              disabled={isSubmitting}
              className="h-8 px-2 text-sea-ink-soft hover:text-sea-ink"
            >
              {cancelLabel}
            </Button>
          )}
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={disabled || isSubmitting}
            className="h-8 rounded-md bg-[var(--sea-ink)] px-3 text-white hover:opacity-92"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin" />
                Saving
              </>
            ) : (
              <>
                <Send />
                {submitLabel}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

type CommentCardProps = {
  comment: ArticleComment
  currentUserId: number | null
  currentUserRole: string | null
  canReply: boolean
  commentsLocked: boolean
  activeReplyTarget: ActiveReplyTarget | null
  replySubmittingId: number | null
  deletingCommentId: number | null
  onStartReply: (commentId: number) => void
  onCancelReply: () => void
  onReplySubmit: (commentId: number, content: string) => Promise<void>
  onDelete: (commentId: number) => Promise<void>
  depth?: number
}

function CommentCard({
  comment,
  currentUserId,
  currentUserRole,
  canReply,
  commentsLocked,
  activeReplyTarget,
  replySubmittingId,
  deletingCommentId,
  onStartReply,
  onCancelReply,
  onReplySubmit,
  onDelete,
  depth = 0,
}: CommentCardProps) {
  const isReplying = activeReplyTarget?.commentId === comment.id
  const hasReplies = Boolean(comment.replies && comment.replies.length > 0)
  const replyIndentClass =
    depth >= 4 ? 'ml-4 pl-4' : 'ml-4 pl-4 sm:ml-8 sm:pl-5'
  const canDelete =
    currentUserId === comment.authorId || currentUserRole === 'admin'
  const isDeleting = deletingCommentId === comment.id

  return (
    <div className="relative border-b border-border/70 pb-6 last:border-b-0 last:pb-0">
      <div className="flex items-baseline gap-x-2 gap-y-1 text-sm">
        <span className="font-semibold text-sea-ink">
          {comment.author.username}
        </span>
        <span className="text-sea-ink-soft">
          {formatCommentDate(comment.createdAt)}
        </span>
      </div>

      <p className="mt-2 whitespace-pre-wrap text-[15px] leading-7 text-sea-ink">
        {comment.content}
      </p>

      <div className="mt-2 flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onStartReply(comment.id)}
          disabled={!canReply || commentsLocked}
          className="h-7 rounded-md px-2 text-sea-ink-soft hover:bg-[var(--link-bg-hover)] hover:text-sea-ink"
        >
          <Reply />
          Reply
        </Button>
        {canDelete && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void onDelete(comment.id)}
            disabled={isDeleting}
            className="h-7 rounded-md px-2 text-sea-ink-soft hover:bg-[var(--link-bg-hover)] hover:text-cg-accent"
          >
            {isDeleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
            Delete
          </Button>
        )}
      </div>

      {isReplying && (
        <div className="mt-3">
          <CommentComposer
            compact
            autoFocus
            placeholder={`Reply to ${comment.author.username}...`}
            submitLabel="Post reply"
            cancelLabel="Close"
            onCancel={onCancelReply}
            onSubmit={(content) => onReplySubmit(comment.id, content)}
            isSubmitting={replySubmittingId === comment.id}
          />
        </div>
      )}

      {hasReplies && (
        <div className={cn('mt-4 border-l border-border/80', replyIndentClass)}>
          <div className="space-y-4">
            {comment.replies!.map((reply) => (
              <CommentCard
                key={reply.id}
                comment={reply}
                currentUserId={currentUserId}
                currentUserRole={currentUserRole}
                canReply={canReply}
                commentsLocked={commentsLocked}
                activeReplyTarget={activeReplyTarget}
                replySubmittingId={replySubmittingId}
                deletingCommentId={deletingCommentId}
                onStartReply={onStartReply}
                onCancelReply={onCancelReply}
                onReplySubmit={onReplySubmit}
                onDelete={onDelete}
                depth={depth + 1}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function ArticleDiscussion({
  articleSlug,
  commentsLocked,
  initialComments,
}: ArticleDiscussionProps) {
  const { user } = useAuth()
  const [comments, setComments] = useState(initialComments)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)
  const [replySubmittingId, setReplySubmittingId] = useState<number | null>(
    null,
  )
  const [deletingCommentId, setDeletingCommentId] = useState<number | null>(
    null,
  )
  const [activeReplyTarget, setActiveReplyTarget] =
    useState<ActiveReplyTarget | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    setComments(initialComments)
    setActiveReplyTarget(null)
    setLoadError(null)
  }, [articleSlug, initialComments])

  async function refreshComments() {
    setIsRefreshing(true)
    setLoadError(null)

    try {
      const nextComments = await fetchArticleComments(articleSlug)
      setComments(nextComments)
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Could not load comments',
      )
    } finally {
      setIsRefreshing(false)
    }
  }

  async function handleCommentSubmit(content: string) {
    setIsSubmittingComment(true)

    try {
      const createdComment = await createArticleComment(articleSlug, content)
      setComments((current) => [...current, { ...createdComment, replies: [] }])
    } finally {
      setIsSubmittingComment(false)
    }
  }

  async function handleReplySubmit(commentId: number, content: string) {
    setReplySubmittingId(commentId)

    try {
      const createdReply = await createCommentReply(commentId, content)
      setComments((current) => insertReply(current, commentId, createdReply))
      setActiveReplyTarget(null)
    } finally {
      setReplySubmittingId(null)
    }
  }

  async function handleDeleteComment(commentId: number) {
    if (!window.confirm('Delete this comment?')) {
      return
    }

    setDeletingCommentId(commentId)
    try {
      await deleteComment(commentId)
      setComments((current) => removeComment(current, commentId))
      setActiveReplyTarget((current) =>
        current?.commentId === commentId ? null : current,
      )
    } finally {
      setDeletingCommentId(null)
    }
  }

  return (
    <section className="mt-16 border-t border-border/80 pt-12">
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-sea-ink-soft">
              <MessageCircleMore className="h-3.5 w-3.5" />
              Discussion
            </div>
            <h2 className="font-serif text-3xl font-bold text-sea-ink">
              Reader thread
            </h2>
          </div>

          <Button
            type="button"
            variant="ghost"
            onClick={refreshComments}
            disabled={isRefreshing}
            className="h-8 rounded-md px-2 text-sea-ink-soft hover:bg-[var(--link-bg-hover)] hover:text-sea-ink"
          >
            {isRefreshing ? (
              <Loader2 className="animate-spin" />
            ) : (
              <MessageCircleMore />
            )}
            Refresh
          </Button>
        </div>

        <div className="mt-8">
          {commentsLocked ? (
            <div className="border-l-2 border-cg-accent/40 pl-4 text-sea-ink-soft">
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 text-cg-accent" />
                <div>
                  <p className="font-semibold text-sea-ink">
                    Comments are locked
                  </p>
                  <p className="mt-1 text-sm">
                    Existing discussion remains visible, but new comments and
                    replies are disabled for this article.
                  </p>
                </div>
              </div>
            </div>
          ) : user ? (
            <CommentComposer
              placeholder="Add your perspective to the article..."
              submitLabel="Post comment"
              onSubmit={handleCommentSubmit}
              isSubmitting={isSubmittingComment}
            />
          ) : (
            <div className="border-l-2 border-border pl-4 text-sm text-sea-ink-soft">
              <span className="text-sea-ink">Want to join the thread?</span>{' '}
              <Link
                to="/login"
                className="font-semibold text-eco-green no-underline"
              >
                Log in
              </Link>{' '}
              to comment or reply.
            </div>
          )}
        </div>

        {loadError && (
          <div className="mt-4 border-l-2 border-cg-accent/40 pl-4 text-sm text-cg-accent">
            {loadError}
          </div>
        )}

        <div className="mt-10 flex items-center justify-between gap-4 border-b border-border/80 pb-3">
          <p className="text-sm font-medium text-sea-ink-soft">
            {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
          </p>
        </div>

        {comments.length === 0 ? (
          <div className="py-12">
            <p className="font-serif text-2xl text-sea-ink">No comments yet.</p>
            <p className="mt-2 text-sm text-sea-ink-soft">
              Start the first thread on this article.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {comments.map((comment) => (
              <CommentCard
                key={comment.id}
                comment={comment}
                currentUserId={user?.id ?? null}
                currentUserRole={user?.role ?? null}
                canReply={Boolean(user)}
                commentsLocked={commentsLocked}
                activeReplyTarget={activeReplyTarget}
                replySubmittingId={replySubmittingId}
                deletingCommentId={deletingCommentId}
                onStartReply={(commentId) =>
                  setActiveReplyTarget((current) =>
                    current?.commentId === commentId ? null : { commentId },
                  )
                }
                onCancelReply={() => setActiveReplyTarget(null)}
                onReplySubmit={handleReplySubmit}
                onDelete={handleDeleteComment}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function insertReply(
  comments: ArticleComment[],
  parentId: number,
  reply: ArticleComment,
): ArticleComment[] {
  return comments.map((comment) => {
    if (comment.id === parentId) {
      return {
        ...comment,
        replies: [...(comment.replies ?? []), reply],
      }
    }

    if (!comment.replies?.length) {
      return comment
    }

    return {
      ...comment,
      replies: insertReply(comment.replies, parentId, reply),
    }
  })
}

function removeComment(
  comments: ArticleComment[],
  commentId: number,
): ArticleComment[] {
  return comments
    .filter((comment) => comment.id !== commentId)
    .map((comment) => ({
      ...comment,
      replies: comment.replies
        ? removeComment(comment.replies, commentId)
        : comment.replies,
    }))
}
