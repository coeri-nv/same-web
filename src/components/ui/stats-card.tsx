import { type LucideIcon } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn, formatNumberOrString } from '@/lib/utils'

const colorVariants = {
  amber: 'text-amber-600 dark:text-amber-400',
  blue: 'text-blue-600 dark:text-blue-400',
  default: 'text-foreground',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  red: 'text-red-600 dark:text-red-400',
  violet: 'text-violet-600 dark:text-violet-400',
} as const

const bgVariants = {
  amber: 'bg-amber-100 dark:bg-amber-900/30',
  blue: 'bg-blue-100 dark:bg-blue-900/30',
  default: 'bg-primary/10',
  emerald: 'bg-emerald-100 dark:bg-emerald-900/30',
  red: 'bg-red-100 dark:bg-red-900/30',
  violet: 'bg-violet-100 dark:bg-violet-900/30',
} as const

const iconVariants = {
  amber: 'text-amber-600 dark:text-amber-400',
  blue: 'text-blue-600 dark:text-blue-400',
  default: 'text-primary',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  red: 'text-red-600 dark:text-red-400',
  violet: 'text-violet-600 dark:text-violet-400',
} as const

// Compact variant for inline stat cards (like in calendarios)
interface StatsCardCompactProps {
  className?: string
  icon: LucideIcon
  title: string
  tooltip?: string
  value: number | string
  variant?: keyof typeof colorVariants
}

interface StatsCardProps {
  className?: string
  description?: string
  icon?: LucideIcon
  iconBg?: boolean
  title: string
  tooltip?: string
  trend?: {
    direction: 'down' | 'up'
    label: string
  }
  value: number | string
  variant?: keyof typeof colorVariants
}

export function StatsCard({
  className,
  description,
  icon: Icon,
  iconBg = true,
  title,
  tooltip,
  value,
  variant = 'default',
}: StatsCardProps) {
  const iconElement = Icon ? (
    <div className={cn('rounded-lg p-1.5', iconBg && bgVariants[variant])}>
      <Icon className={cn('size-4', iconVariants[variant])} />
    </div>
  ) : null

  return (
    <Card className={cn(className)}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-muted-foreground text-xs font-medium">{title}</CardTitle>
        {tooltip && iconElement ? (
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>{iconElement}</TooltipTrigger>
              <TooltipContent className="max-w-56 text-xs" side="top">
                {tooltip}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          iconElement
        )}
      </CardHeader>
      <CardContent>
        <div className={cn('text-2xl font-bold', colorVariants[variant])}>
          {formatNumberOrString(value)}
        </div>
        {description && <p className="text-muted-foreground text-[11px]">{description}</p>}
      </CardContent>
    </Card>
  )
}

export function StatsCardCompact({
  className,
  icon: Icon,
  title,
  tooltip,
  value,
  variant = 'default',
}: StatsCardCompactProps) {
  const iconElement = (
    <div className={cn('rounded-lg p-2', bgVariants[variant])}>
      <Icon className={cn('size-5', iconVariants[variant])} />
    </div>
  )

  return (
    <Card className={cn(className)}>
      <div className="flex items-center gap-3 p-4">
        {tooltip ? (
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>{iconElement}</TooltipTrigger>
              <TooltipContent className="max-w-56 text-xs" side="top">
                {tooltip}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          iconElement
        )}
        <div>
          <p className="text-muted-foreground text-xs font-medium">{title}</p>
          <p className={cn('text-2xl font-bold', colorVariants[variant])}>
            {formatNumberOrString(value)}
          </p>
        </div>
      </div>
    </Card>
  )
}
