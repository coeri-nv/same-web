import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const TIPO_STYLES: Record<string, string> = {
  'Não Obrigatório':
    'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-900/30',
  Obrigatório:
    'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/30',
}

/**
 * Estilos dos tipos que chegam do relatório como texto livre. A comparação é
 * por trecho para cobrir variações como "Convalidação de Estágio" ou
 * "Equiparação/Convalidação", com as mesmas cores do gráfico "Estágios por
 * Tipo" do dashboard (âmbar para equiparação, verde para convalidação).
 */
const TIPO_STYLES_ESPECIAIS: Array<{ style: string; trecho: string }> = [
  {
    style:
      'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/30',
    trecho: 'Equiparação',
  },
  {
    style:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30',
    trecho: 'Convalidação',
  },
]

const DEFAULT_STYLE =
  'bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/50'

interface TipoEstagioBadgeProps {
  className?: string
  tipo: string
}

/**
 * Badge do tipo do estágio no relatório: Obrigatório, Não Obrigatório,
 * Equiparação e Convalidação.
 */
export function TipoEstagioBadge({ className, tipo }: TipoEstagioBadgeProps) {
  return (
    <Badge className={cn(estiloDoTipo(tipo), 'font-medium', className)} variant="secondary">
      {tipo}
    </Badge>
  )
}

/** Estilo do badge de um tipo de estágio. */
function estiloDoTipo(tipo: string): string {
  const estilo = TIPO_STYLES[tipo]
  if (estilo) return estilo

  const normalizado = tipo.trim().toLowerCase()
  const especial = TIPO_STYLES_ESPECIAIS.find(({ trecho }) =>
    normalizado.includes(trecho.toLowerCase()),
  )
  return especial?.style ?? DEFAULT_STYLE
}
