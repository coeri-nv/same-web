'use client'

import { type HTMLAttributes, useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

// Parâmetros da cascata automática (módulo-compartilhado entre todos os FadeIn)
const ETAPA_CASCATA = 140 /** passo entre elementos que entram juntos na viewport */
const JANELA_CASCATA = 650 /** elementos que entram nessa janela (ms) continuam a mesma fila */
const LIMITE_CASCATA = 980 /** teto do acúmulo, para não travar a leitura */

let ultimoDisparo = 0
let atrasoAcumulado = 0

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
  const [delayTotal, setDelayTotal] = useState(delay)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setDelayTotal(delay + proximoAtraso())
          setIsVisible(true)
          observer.unobserve(element)
        }
      },
      { threshold: 0.05 },
    )

    observer.observe(element)
    // eslint-disable-next-line consistent-return
    return () => observer.disconnect()
  }, [delay])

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
      style={{
        transitionDelay: `${delayTotal}ms`,
        transitionDuration: `${duration}ms`,
      }}
      {...props}
    >
      {children}
    </div>
  )
}

/**
 * Devolve o atraso do próximo elemento a entrar na viewport.
 * Elementos que entram durante a rolagem contínua se enfileiram numa única
 * sequência (de cima para baixo, na ordem de entrada) — a página acende em
 * cascata inteira; quando a leitura fica parada, a fila zera e o próximo
 * elemento entra sem espera.
 */
function proximoAtraso(): number {
  const agora = Date.now()
  if (agora - ultimoDisparo > JANELA_CASCATA) {
    atrasoAcumulado = 0
  } else {
    atrasoAcumulado = Math.min(atrasoAcumulado + ETAPA_CASCATA, LIMITE_CASCATA)
  }
  ultimoDisparo = agora
  return atrasoAcumulado
}
