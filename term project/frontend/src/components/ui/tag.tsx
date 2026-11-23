import type { ComponentProps, ReactNode } from 'react'
import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

import { cn } from '#/lib/utils'

const tagBadgeVariants = cva(
  'inline-flex max-w-full items-center gap-1.5 rounded-full border font-bold leading-none shadow-sm transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default:
          'border-[var(--chip-line)] bg-[var(--chip-bg)] text-[var(--sea-ink)]',
        accent: 'border-transparent bg-[var(--cg-accent)] text-white',
        overlay:
          'border-white/45 bg-white/90 text-[var(--sea-ink)] backdrop-blur-sm',
        strong: 'border-[var(--sea-ink)] bg-[var(--sea-ink)] text-white',
        muted:
          'border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink-soft)]',
      },
      size: {
        xs: 'px-2.5 py-1 text-[0.68rem]',
        sm: 'px-3 py-1 text-xs',
        md: 'px-4 py-1.5 text-xs',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'sm',
    },
  },
)

type TagBadgeProps = ComponentProps<'span'> &
  VariantProps<typeof tagBadgeVariants> & {
    caps?: boolean
    icon?: ReactNode
  }

export function TagBadge({
  className,
  variant,
  size,
  caps = false,
  icon,
  children,
  ...props
}: TagBadgeProps) {
  return (
    <span
      className={cn(
        tagBadgeVariants({ variant, size }),
        caps && 'uppercase tracking-[0.12em]',
        className,
      )}
      {...props}
    >
      {icon}
      {typeof children === 'string' || typeof children === 'number' ? (
        <span className="truncate">{children}</span>
      ) : (
        children
      )}
    </span>
  )
}

type TagListProps = Omit<TagBadgeProps, 'children' | 'className'> & {
  tags: Array<string>
  className?: string
  tagClassName?: string
}

export function TagList({
  tags,
  className,
  tagClassName,
  ...tagProps
}: TagListProps) {
  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {tags.map((tag) => (
        <TagBadge key={tag} className={tagClassName} {...tagProps}>
          {tag}
        </TagBadge>
      ))}
    </div>
  )
}
