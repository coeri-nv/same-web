'use client'

import { CircleX, Info, TriangleAlert } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'

interface ObservationCardProps {
  children?: React.ReactNode
  type?: 'danger' | 'info' | 'warning'
}

const variants = {
  danger: {
    card: 'border-l-red-500 bg-red-50/50 dark:bg-red-950/20',
    icon: CircleX,
    iconColor: 'text-red-600 dark:text-red-400',
    title: 'Importante',
    titleColor: 'text-red-700 dark:text-red-300',
  },
  info: {
    card: 'border-l-blue-500 bg-blue-50/50 dark:bg-blue-950/20',
    icon: Info,
    iconColor: 'text-blue-600 dark:text-blue-400',
    title: 'Informação',
    titleColor: 'text-blue-700 dark:text-blue-300',
  },
  warning: {
    card: 'border-l-yellow-500 bg-yellow-50/50 dark:bg-yellow-950/20',
    icon: TriangleAlert,
    iconColor: 'text-yellow-600 dark:text-yellow-400',
    title: 'Atenção',
    titleColor: 'text-yellow-700 dark:text-yellow-300',
  },
} satisfies Record<
  NonNullable<ObservationCardProps['type']>,
  {
    card: string
    icon: React.ElementType
    iconColor: string
    title: string
    titleColor: string
  }
>

export function ObservationCard({ children, type = 'info' }: ObservationCardProps) {
  const variant = variants[type]
  const Icon = variant.icon

  return (
    <Card className={`border-l-4 ${variant.card}`}>
      <CardContent className="flex items-start gap-3 p-4">
        <Icon className={`mt-0.5 size-4 shrink-0 ${variant.iconColor}`} />

        <div className="text-muted-foreground space-y-1 text-xs">
          <p className={`font-medium ${variant.titleColor}`}>{variant.title}</p>

          {children}
        </div>
      </CardContent>
    </Card>
  )
}
