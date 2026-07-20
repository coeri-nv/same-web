'use client'

import type { ReactNode } from 'react'

import { Inbox, type LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

interface EmptyStateProps {
  /** Optional action button rendered below the description */
  action?: ReactNode
  /** Optional CSS class for the wrapper */
  className?: string
  /** Descriptive text explaining the empty state */
  description?: string
  /** Icon component to display. Defaults to Inbox */
  icon?: LucideIcon
  /** Main heading text */
  title: string
}

/**
 * A reusable empty state component for displaying placeholder content
 * when there is no data to show.
 */
export function EmptyState({
  action,
  className,
  description,
  icon: Icon = Inbox,
  title,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 px-4 py-12 text-center',
        className,
      )}
    >
      <div className="bg-muted/50 mb-2 flex size-12 items-center justify-center rounded-full">
        <Icon className="text-muted-foreground size-6" />
      </div>
      <p className="text-sm font-medium">{title}</p>
      {description && <p className="text-muted-foreground max-w-xs text-xs">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
