import { cn, formatPercentValue } from '@/lib/utils'

interface IntegralizationBarProps {
  showLabel?: boolean
  size?: 'md' | 'sm'
  value: number
}

export function IntegralizationBar({
  showLabel = true,
  size = 'sm',
  value,
}: IntegralizationBarProps) {
  const getColor = (val: number) => {
    if (val >= 75) return 'bg-emerald-500'
    if (val >= 50) return 'bg-amber-500'
    if (val >= 25) return 'bg-orange-500'
    return 'bg-red-500'
  }

  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          'bg-muted flex-1 overflow-hidden rounded-full',
          size === 'sm' ? 'h-2' : 'h-2.5',
        )}
      >
        <div
          className={cn('h-full rounded-full transition-all duration-500', getColor(value))}
          style={{ width: `${Math.min(value, 100)}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-muted-foreground min-w-[3ch] text-right text-xs tabular-nums">
          {formatPercentValue(value, 1)}
        </span>
      )}
    </div>
  )
}
