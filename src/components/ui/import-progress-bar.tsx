'use client'

import { Clock } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'

interface ImportProgressBarProps {
  /** Custom className for the wrapper div */
  className?: string
  /** Index of the current tip to display */
  currentTipIndex?: number
  /** Optional filename shown below progress details */
  fileName?: string
  /** Extra content rendered below the progress bar and above the footer */
  footer?: ReactNode
  /** Current upload progress (0–100) */
  progress: number
  /** Optional start timestamp (Date.now()) to show elapsed time */
  startTime?: number
  /** Status text displayed next to the pulsing dot */
  statusText: string
  /** Optional array of tips to cycle through during import */
  tips?: string[]
}

export function ImportProgressBar({
  className = '',
  currentTipIndex = 0,
  fileName,
  footer,
  progress,
  startTime,
  statusText,
  tips,
}: ImportProgressBarProps) {
  const [elapsedMs, setElapsedMs] = useState(0)
  const timerRef = useRef<null | ReturnType<typeof setInterval>>(null)

  useEffect(() => {
    if (startTime) {
      // Set initial elapsed time immediately for responsive display
      setElapsedMs(Date.now() - startTime) // eslint-disable-line react-hooks/set-state-in-effect

      timerRef.current = setInterval(() => {
        setElapsedMs(Date.now() - startTime)
      }, 1_000)
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  }, [startTime])

  return (
    <div
      className={`border-primary/40 bg-primary/5 flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 transition-all duration-500 ${className}`}
    >
      <div className="mb-5 flex w-full max-w-sm flex-col gap-2">
        {/* ── Progress bar with gradient + shimmer ── */}
        <div className="bg-muted/60 h-3 w-full overflow-hidden rounded-full shadow-inner">
          <motion.div
            animate={{ width: `${progress}%` }}
            className="relative h-full rounded-full"
            initial={{ width: '0%' }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          >
            {/* Gradient fill */}
            <div className="from-primary to-primary/70 absolute inset-0 rounded-full bg-linear-to-r" />
            {/* Shimmer overlay */}
            <div className="absolute inset-0 overflow-hidden rounded-full">
              <div className="via-primary-foreground/25 h-full w-1/3 animate-[shimmer_1.8s_ease-in-out_infinite] rounded-full bg-linear-to-r from-transparent to-transparent" />
            </div>
          </motion.div>
        </div>

        {/* ── Percentage + status ── */}
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground inline-flex items-center gap-1.5 text-xs">
            <span className="bg-primary/20 inline-block size-1.5 animate-pulse rounded-full" />
            {statusText}
          </span>
          <span className="text-muted-foreground text-xs font-medium tabular-nums" key={progress}>
            <motion.span
              animate={{ scale: progress === 100 ? [1, 1.15, 1] : 1 }}
              className="inline-block"
              transition={{ duration: 0.4 }}
            >
              {progress}%
            </motion.span>
          </span>
        </div>
      </div>

      {/* ── Elapsed time ── */}
      {startTime && (
        <div className="mb-4 flex w-full max-w-sm items-center justify-center">
          <motion.div
            animate={{ opacity: 1 }}
            className="text-muted-foreground/60 inline-flex items-center gap-1.5 text-[10px]"
            initial={{ opacity: 0 }}
            transition={{ delay: 0.3, duration: 0.4 }}
          >
            <Clock className="size-3" />
            <span className="tabular-nums">{formatElapsed(elapsedMs)}</span>
          </motion.div>
        </div>
      )}

      {/* ── Rotating tips ── */}
      {tips && tips.length > 0 && (
        <>
          <div className="mb-5 flex h-10 w-full max-w-sm items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="text-muted-foreground flex items-start gap-2 text-center text-xs leading-relaxed"
                exit={{ opacity: 0, y: -8 }}
                initial={{ opacity: 0, y: 8 }}
                key={currentTipIndex}
                transition={{ duration: 0.35, ease: 'easeOut' }}
              >
                <span className="text-primary/60 mt-px inline-block shrink-0 text-[10px] font-bold select-none">
                  💡
                </span>
                <span>{tips[currentTipIndex % tips.length]}</span>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* ── Dot indicators ── */}
          <div className="mb-4 flex items-center gap-1">
            {tips.slice(0, Math.min(5, tips.length)).map((_, i) => (
              <div
                className={`h-1 rounded-full transition-all duration-500 ${
                  i === currentTipIndex % tips.length ? 'bg-primary w-3' : 'bg-primary/20 w-1'
                }`}
                key={i}
              />
            ))}
            {tips.length > 5 && (
              <>
                <span className="text-muted-foreground/40 mx-0.5 text-[10px]">·</span>
                {tips.slice(5, 10).map((_, i) => (
                  <div
                    className={`h-1 rounded-full transition-all duration-500 ${
                      i + 5 === currentTipIndex % tips.length
                        ? 'bg-primary w-3'
                        : 'bg-primary/20 w-1'
                    }`}
                    key={i + 5}
                  />
                ))}
              </>
            )}
          </div>
        </>
      )}

      {/* ── Custom footer content ── */}
      {footer}

      {/* ── Default footer ── */}
      {!footer && (
        <>
          {fileName && (
            <p className="text-muted-foreground text-[10px]">
              {fileName} — Não feche esta página durante a importação.
            </p>
          )}
          <p className="text-muted-foreground/60 mt-1 max-w-xs text-center text-[10px]">
            O servidor pode ficar temporariamente indisponível durante o processamento dos dados.
          </p>
        </>
      )}
    </div>
  )
}

function formatElapsed(ms: number): string {
  if (ms < 1_000) return '0s'
  if (ms < 60_000) return `${Math.floor(ms / 1_000)}s`
  const minutes = Math.floor(ms / 60_000)
  const seconds = Math.floor((ms % 60_000) / 1_000)
  if (minutes < 60) return `${minutes}min ${seconds}s`
  const hours = Math.floor(minutes / 60)
  const remainingMin = minutes % 60
  return `${hours}h ${remainingMin}min`
}
