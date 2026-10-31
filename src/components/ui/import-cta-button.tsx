'use client'

import { FileUp } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'

const IMPORT_TAB_LABELS = {
  estagios: 'estágios',
  frequencias: 'frequências',
  matriculas: 'matrículas',
} as const

export type ImportTab = keyof typeof IMPORT_TAB_LABELS

interface ImportCtaButtonProps {
  /*   * Which import tab the button should open (matrículas, frequências or estágios)
   */
  tab: ImportTab
}

/**
 * Button that navigates to the import page already on the corresponding tab.
 * Used in empty states to guide the user to import the missing data.
 */
export function ImportCtaButton({ tab }: ImportCtaButtonProps) {
  return (
    <Button asChild className="text-foreground gap-1.5 text-xs" size="sm" variant="outline">
      <Link href={`${routes.importacoes}?tab=${tab}`}>
        <FileUp className="size-3.5" />
        Importar relatório de {IMPORT_TAB_LABELS[tab]}
      </Link>
    </Button>
  )
}
