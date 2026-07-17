'use client'

import ExcelJS from 'exceljs'
import { AlertTriangle, FileSpreadsheet, Upload, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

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
import { importMatriculasAction } from '@/lib/actions/students'
import { toApiError } from '@/lib/errors'
import { handleApiError } from '@/lib/toast-errors'
import { useSystemStore } from '@/stores/system-store'

const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50 MB

/** Required column headers in the XLSX import file */
const REQUIRED_COLUMNS = [
  'campus',
  'polo',
  'coordenacao',
  'curso',
  'nome_estudante',
  'nome_social',
  'situacao',
  'celular',
  'email_institucional',
  'data_de_ingresso',
  'periodo_entrada',
  'data_provavel_conclusao',
  'matricula',
  'matriz_de_vinculo',
  'integralizacao_porcentagem_disciplinas',
  'tcc',
  'estagio',
  'atividade_complementar',
  'periodo_atual',
  'ultima_modificacao_status',
] as const

interface FileValidationResult {
  missingColumns: string[]
  totalRows: number
}

export function MatriculasImportContent() {
  const router = useRouter()
  const setSystemUnavailable = useSystemStore((state) => state.setSystemUnavailable)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [totalRows, setTotalRows] = useState(0)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [statusText, setStatusText] = useState('')
  const [isDragOver, setIsDragOver] = useState(false)

  // ── File selection ──

  function openFilePicker() {
    fileInputRef.current?.click()
  }

  function handleFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    if (file) validateAndSetFile(file)
    e.target.value = ''
  }

  async function validateAndSetFile(file: File) {
    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      toast.error('Formato inválido', {
        description: 'Selecione um arquivo no formato .xlsx',
        duration: 4_000,
      })
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.error('Arquivo muito grande', {
        description: `O arquivo selecionado tem ${formatFileSize(file.size)}. O limite máximo é ${formatFileSize(MAX_FILE_SIZE)}.`,
        duration: 5_000,
      })
      return
    }

    // Validate columns before accepting the file
    try {
      const result = await validateFileColumns(file)

      if (result.missingColumns.length > 0) {
        const columnList = result.missingColumns.join(' · ')
        toast.error('Colunas obrigatórias ausentes', {
          description: `${result.missingColumns.length} coluna${result.missingColumns.length > 1 ? 's' : ''} obrigatória${result.missingColumns.length > 1 ? 's' : ''} não encontrada${result.missingColumns.length > 1 ? 's' : ''}: ${columnList}`,
          duration: 8_000,
        })
        return
      }

      setSelectedFile(file)
      setTotalRows(result.totalRows)
    } catch {
      toast.error('Erro ao ler arquivo', {
        description: 'Não foi possível ler o arquivo. Verifique se é um .xlsx válido.',
        duration: 5_000,
      })
    }
  }

  function clearSelectedFile() {
    setSelectedFile(null)
    setTotalRows(0)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // ── Drag & drop ──

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)

    const file = e.dataTransfer.files?.[0] ?? null
    if (file) validateAndSetFile(file)
  }

  // ── Upload logic ──

  async function handleConfirmImport() {
    if (!selectedFile) return

    setIsUploading(true)
    setUploadProgress(0)
    setStatusText('Preparando arquivo...')

    // Simulated smooth progress up to 80% while waiting for the server
    const startTime = Date.now()
    const progressTimer = setInterval(() => {
      const elapsed = Date.now() - startTime
      const pct = Math.min(80, (elapsed / 4_000) * 80)
      setUploadProgress(pct)
      setStatusText(pct < 40 ? 'Enviando arquivo...' : 'Importando dados...')
    }, 80)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const result = await importMatriculasAction(formData)

      clearInterval(progressTimer)
      setUploadProgress(100)
      setStatusText('Importação concluída!')

      if (result.success) {
        toast.success('Matrículas importadas com sucesso!', {
          description: `Arquivo: ${selectedFile.name}`,
          duration: 5_000,
        })

        // Brief pause so user sees 100% before redirect
        await new Promise((resolve) => setTimeout(resolve, 800))

        setSystemUnavailable(true)
        router.push(routes.sistemaIndisponivel)
      } else {
        // Single error toast via handleApiError already handles display
        handleApiError(result.error, {
          fallbackMessage: 'Erro ao importar matrículas',
        })
      }
    } catch (err) {
      clearInterval(progressTimer)

      // Single error toast via handleApiError already handles display
      handleApiError(toApiError(err), {
        fallbackMessage: 'Erro ao importar matrículas',
      })
    } finally {
      setIsUploading(false)
      setUploadProgress(0)
      setStatusText('')
    }
  }

  // ── Helpers ──

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const dropZoneBorder = isDragOver
    ? 'border-primary bg-primary/5'
    : 'border-muted-foreground/25 bg-muted/10 hover:border-muted-foreground/40 hover:bg-muted/20'

  return (
    <>
      <input
        accept=".xlsx"
        className="hidden"
        onChange={handleFilePick}
        ref={fileInputRef}
        type="file"
      />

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
          {isUploading ? (
            /* ── Upload progress state ── */
            <div className="border-primary/40 bg-primary/5 flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-12 transition-colors">
              <div className="mb-6 flex w-full max-w-sm flex-col gap-3">
                {/* Progress bar */}
                <div className="bg-muted h-2.5 w-full overflow-hidden rounded-full">
                  <div
                    className="bg-primary h-full rounded-full transition-all duration-200 ease-out"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>

                {/* Percentage + status */}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-xs">{statusText}</span>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {uploadProgress}%
                  </span>
                </div>
              </div>

              <p className="text-muted-foreground text-[10px]">
                {selectedFile?.name} — Não feche esta página durante a importação.
              </p>
            </div>
          ) : (
            /* ── Normal / idle state ── */
            <div
              className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-12 transition-colors ${dropZoneBorder}`}
              onClick={!selectedFile ? openFilePicker : undefined}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
            >
              <div className="bg-primary/10 mb-4 flex h-12 w-12 items-center justify-center rounded-full">
                <Upload className="text-primary h-6 w-6" />
              </div>

              {selectedFile ? (
                /* ── File selected state ── */
                <>
                  <div className="mb-3 flex items-center gap-2">
                    <FileSpreadsheet className="text-primary size-5" />
                    <span className="text-sm font-medium">{selectedFile.name}</span>
                    <span className="text-muted-foreground text-xs">
                      ({formatFileSize(selectedFile.size)})
                    </span>
                  </div>

                  <div className="bg-muted/30 mb-4 flex items-center gap-4 rounded-md px-4 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">
                        Registros
                      </span>
                      <span className="text-sm font-semibold tabular-nums">
                        {totalRows.toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <div className="bg-muted-foreground/20 h-4 w-px" />
                    <div className="flex items-center gap-1.5">
                      <span className="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">
                        Colunas
                      </span>
                      <span className="text-sm font-semibold tabular-nums">
                        {REQUIRED_COLUMNS.length}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button className="gap-2 text-xs" size="sm">
                          <Upload className="size-3.5" />
                          Importar {selectedFile.name}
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
                            <strong>tornará o sistema indisponível</strong> durante o processamento.
                            Deseja realmente continuar?
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel size="sm">Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleConfirmImport}
                            size="sm"
                            variant="destructive"
                          >
                            Iniciar Importação
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>

                    <Button
                      className="gap-1.5 text-xs"
                      onClick={clearSelectedFile}
                      size="sm"
                      variant="ghost"
                    >
                      <X className="size-3" />
                      Remover
                    </Button>
                  </div>
                </>
              ) : (
                /* ── No file selected state ── */
                <>
                  <p className="mb-1 text-sm font-medium">Arraste o relatório de matrículas aqui</p>
                  <p className="text-muted-foreground mb-4 text-xs">ou clique para selecionar</p>
                  <p className="text-muted-foreground mb-4 text-xs">
                    Formatos aceitos: .xlsx (máx. {formatFileSize(MAX_FILE_SIZE)})
                  </p>

                  <Button className="pointer-events-none gap-2 text-xs" size="sm" variant="outline">
                    <FileSpreadsheet className="size-3.5" />
                    Selecionar Arquivo .xlsx
                  </Button>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  )
}

function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/[\s-]+/g, '_') // spaces/hyphens → underscore
    .replace(/[^a-z0-9_]/g, '') // remove special chars
}

/**
 * Reads the first row of an XLSX file and checks that all required columns exist.
 * Also counts the number of data rows (excluding the header).
 */
async function validateFileColumns(file: File): Promise<FileValidationResult> {
  const buffer = await file.arrayBuffer()
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer)

  const worksheet = workbook.worksheets[0]
  if (!worksheet) {
    return { missingColumns: ['Planilha não encontrada no arquivo'], totalRows: 0 }
  }

  const headerRow = worksheet.getRow(1)
  const fileHeaders: string[] = []

  headerRow.eachCell({ includeEmpty: false }, (cell) => {
    const val = cell.value?.toString() ?? ''
    if (val) fileHeaders.push(normalizeHeader(val))
  })

  const normalizedRequired = REQUIRED_COLUMNS.map(normalizeHeader)
  const missingColumns = normalizedRequired.filter((col) => !fileHeaders.includes(col))

  // Count data rows (total rows minus header row)
  const totalRows = Math.max(0, worksheet.rowCount - 1)

  return { missingColumns, totalRows }
}
