import { useEffect } from 'react'
import { Button } from '#/components/ui/button'
import { TagList } from '#/components/ui/tag'
import { MdDeleteOutline, MdEdit, MdVisibility } from 'react-icons/md'
import type { ModerationArticle, SectionHeaderProps } from './types'

let bodyScrollLockCount = 0
let previousBodyOverflow = ''

export function useBodyScrollLock() {
  useEffect(() => {
    if (typeof document === 'undefined') return

    if (bodyScrollLockCount === 0) {
      previousBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
    }

    bodyScrollLockCount += 1

    return () => {
      bodyScrollLockCount = Math.max(0, bodyScrollLockCount - 1)

      if (bodyScrollLockCount === 0) {
        document.body.style.overflow = previousBodyOverflow
      }
    }
  }, [])
}

export function SectionHeader({
  icon,
  title,
  summary,
  action,
}: SectionHeaderProps) {
  return (
    <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-[var(--sea-ink)]/5 text-xl text-[var(--sea-ink)]">
          {icon}
        </div>
        <div>
          <h2 className="m-0 text-xl font-extrabold tracking-tight text-[var(--sea-ink)]">
            {title}
          </h2>
          {summary ? (
            <p className="m-0 mt-1 text-sm leading-6 text-[var(--sea-ink-soft)]">
              {summary}
            </p>
          ) : null}
        </div>
      </div>
      {action ? (
        <div className="flex shrink-0 items-center">{action}</div>
      ) : null}
    </div>
  )
}

export function FutureArticleActions({
  direction = 'horizontal',
}: {
  direction?: 'horizontal' | 'vertical'
}) {
  const isVertical = direction === 'vertical'

  return (
    <div
      className={
        isVertical
          ? 'flex min-w-[5.75rem] flex-col items-stretch gap-1.5'
          : 'flex flex-wrap items-center gap-2'
      }
    >
      {[
        { icon: <MdVisibility />, label: 'View' },
        { icon: <MdEdit />, label: 'Update' },
        { icon: <MdDeleteOutline />, label: 'Delete' },
      ].map((action) => (
        <Button
          key={action.label}
          variant="outline"
          size="xs"
          disabled
          title="Article moderation page is a future TODO"
          className={`border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink-soft)] hover:bg-[var(--link-bg-hover)] ${
            isVertical ? 'justify-start' : ''
          }`}
        >
          {action.icon}
          {action.label}
        </Button>
      ))}
    </div>
  )
}

export function ArticleActions({
  article,
  direction = 'horizontal',
  busy = false,
  hideView = false,
  onView,
  onEdit,
  onDelete,
}: {
  article: ModerationArticle
  direction?: 'horizontal' | 'vertical'
  busy?: boolean
  hideView?: boolean
  onView: (article: ModerationArticle) => void
  onEdit: (article: ModerationArticle) => void
  onDelete: (article: ModerationArticle) => void
}) {
  const isVertical = direction === 'vertical'
  const baseClass = `border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)] ${
    isVertical ? 'justify-start' : ''
  }`

  return (
    <div
      className={
        isVertical
          ? 'flex min-w-[6rem] flex-col items-stretch gap-1.5'
          : 'flex flex-wrap items-center gap-2'
      }
    >
      {hideView ? null : (
        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={busy}
          className={baseClass}
          onClick={() => onView(article)}
        >
          <MdVisibility />
          View
        </Button>
      )}
      <Button
        type="button"
        variant="outline"
        size="xs"
        disabled={busy}
        className={baseClass}
        onClick={() => onEdit(article)}
      >
        <MdEdit />
        Update
      </Button>
      <Button
        type="button"
        variant="outline"
        size="xs"
        disabled={busy}
        className={`border-[color-mix(in_oklab,var(--cg-accent)_28%,var(--line))] text-[var(--cg-accent)] hover:bg-[color-mix(in_oklab,var(--cg-accent)_10%,var(--paper-bg))] ${
          isVertical ? 'justify-start' : ''
        }`}
        onClick={() => onDelete(article)}
      >
        <MdDeleteOutline />
        Delete
      </Button>
    </div>
  )
}

export function CardImage({
  src,
  alt,
  position,
  className = '',
}: {
  src: string
  alt: string
  position: string
  className?: string
}) {
  return (
    <div
      className={`overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] ${className}`}
    >
      <img
        src={src}
        alt={alt}
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        style={{ objectPosition: position }}
      />
    </div>
  )
}

export function TagChips({
  tagNames,
  className = '',
}: {
  tagNames: Array<string>
  className?: string
}) {
  return (
    <TagList
      tags={tagNames}
      size="xs"
      caps
      className={className}
      tagClassName="max-w-[9rem]"
    />
  )
}
