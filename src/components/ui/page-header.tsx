import { type ReactNode } from 'react'

import { FadeIn } from '@/components/ui/fade-in'

interface PageHeaderProps {
  children?: ReactNode
  description?: string
  title: string
}

export function PageHeader({ children, description, title }: PageHeaderProps) {
  return (
    <FadeIn>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {description && <p className="text-muted-foreground text-sm">{description}</p>}
        </div>
        {children}
      </div>
    </FadeIn>
  )
}
