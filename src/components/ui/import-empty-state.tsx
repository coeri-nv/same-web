'use client'

import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { EmptyState } from '@/components/ui/empty-state'
import { ImportCtaButton, type ImportTab } from '@/components/ui/import-cta-button'

interface ImportEmptyStateProps {
  /** Optional CSS class for the wrapper */
  className?: string
  /** Descriptive text explaining the empty state */
  description?: string
  /** Icon component to display. Defaults to Inbox */
  icon?: LucideIcon
  /** Optional extra action rendered next to the import button (e.g. a secondary link) */
  secondaryAction?: ReactNode
  /** Which import tab the CTA should open (matrículas or frequências) */
  tab: ImportTab
  /** Main heading text */
  title: string
}

/**
 * Standardized empty state for screens without imported data: renders the
 * empty-state layout plus a button that navigates to the import page already
 * on the corresponding tab. Use this component in every "no data to start"
 * occurrence instead of duplicating the markup.
 */
export function ImportEmptyState({
  className,
  description,
  icon,
  secondaryAction,
  tab,
  title,
}: ImportEmptyStateProps) {
  return (
    <EmptyState
      action={
        <div className="flex flex-wrap items-center justify-center gap-2">
          <ImportCtaButton tab={tab} />
          {secondaryAction}
        </div>
      }
      className={className}
      description={description}
      icon={icon}
      title={title}
    />
  )
}
