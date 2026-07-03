'use client'

import { AlertTriangle, FileSpreadsheet, Upload } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { ObservationCard } from '@/components/observation-card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { routes } from '@/config/routes'
import { useSystemStore } from '@/stores/system-store'

export function MatriculasImportContent() {
  const router = useRouter()
  const setSystemUnavailable = useSystemStore((state) => state.setSystemUnavailable)

  function handleConfirmImport() {
    setSystemUnavailable(true)
    router.push(routes.sistemaIndisponivel)
  }

  return (
    <>
      <ObservationCard type="danger">
        <p>
          A importação do relatório de matrículas{' '}
          <strong>apagará todos os dados de estudantes existentes</strong>.
        </p>
        <p>
          Serão preservadas apenas as configurações realizadas nas páginas do grupo{' '}
          <strong>Configurações</strong>.
        </p>
        <p>
          O <strong>sistema ficará indisponível</strong> durante todo o processamento da importação,
          voltando ao funcionamento normal apenas após sua conclusão.
        </p>
      </ObservationCard>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Upload de Relatório de Matrículas</CardTitle>
          <CardDescription className="text-xs">
            Selecione o arquivo .xlsx do relatório de matrículas para importar os dados estudantis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border-muted-foreground/25 bg-muted/10 hover:border-muted-foreground/40 hover:bg-muted/20 flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-12 transition-colors">
            <div className="bg-primary/10 mb-4 flex h-12 w-12 items-center justify-center rounded-full">
              <Upload className="text-primary h-6 w-6" />
            </div>
            <p className="mb-1 text-sm font-medium">Arraste o relatório de matrículas aqui</p>
            <p className="text-muted-foreground mb-4 text-xs">Formatos aceitos: .xlsx</p>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button className="gap-2 text-xs" size="sm" variant="outline">
                  <FileSpreadsheet className="size-3.5" />
                  Selecionar Arquivo .xlsx
                </Button>
              </AlertDialogTrigger>

              <AlertDialogContent size="sm">
                <AlertDialogHeader>
                  <AlertDialogMedia>
                    <AlertTriangle className="text-destructive size-8" />
                  </AlertDialogMedia>
                  <AlertDialogTitle>Confirmar Importação</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação <strong>apagará todos os dados de estudantes</strong> e{' '}
                    <strong>tornará o sistema indisponível</strong> durante o processamento. Deseja
                    realmente continuar?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel size="sm">Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleConfirmImport} size="sm" variant="destructive">
                    Iniciar Importação
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <p className="text-muted-foreground mt-3 text-[10px]">
              A funcionalidade de upload estará disponível após integração com o backend.
            </p>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
