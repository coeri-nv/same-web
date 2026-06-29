'use client'

import { type HTMLAttributes, useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

interface FadeInProps extends HTMLAttributes<HTMLDivElement> {
  delay?: number
  direction?: 'down' | 'up'
  duration?: number
}

export function FadeIn({
  children,
  className,
  delay = 0,
  direction = 'up',
  duration = 400,
  ...props
}: FadeInProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.unobserve(element)
        }
      },
      { threshold: 0.05 },
    )

    observer.observe(element)
    // eslint-disable-next-line consistent-return
    return () => observer.disconnect()
  }, [])

  return (
    <div
      className={cn(
        'transition-all',
        direction === 'up' && 'translate-y-3',
        direction === 'down' && '-translate-y-3',
        isVisible ? 'translate-y-0 opacity-100' : 'opacity-0',
        className,
      )}
      ref={ref}
      style={{ transitionDelay: `${delay}ms`, transitionDuration: `${duration}ms` }}
      {...props}
    >
      {children}
    </div>
  )
}
