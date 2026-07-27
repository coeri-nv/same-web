'use client'

import confetti from 'canvas-confetti'
import ExcelJS from 'exceljs'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Columns,
  FileSpreadsheet,
  GraduationCap,
  ListX,
  RefreshCw,
  Timer,
  Upload,
  X,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import type { ApiImportErrorDTO, ApiImportSummaryDTO } from '@/types/api'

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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ImportProgressBar } from '@/components/ui/import-progress-bar'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { routes } from '@/config/routes'
import { useImportProgress } from '@/hooks/use-import-progress'
import { importMatriculasAction } from '@/lib/actions/students'
import { toApiError } from '@/lib/errors'
import { handleApiError } from '@/lib/toast-errors'
import { useImportBlockStore } from '@/stores/import-block-store'

const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50 MB

const IMPORT_TIPS = [
  'A importação pode levar alguns minutos dependendo do tamanho do arquivo.',
  'Os dados existentes serão substituídos pelos novos dados importados.',
  'Configurações de cursos, calendários e semestres não são afetadas.',
  'Após a conclusão, você será redirecionado ao Dashboard.',
  'Verifique se o relatório contém todas as colunas obrigatórias antes de importar.',
  'Mantenha esta página aberta até a importação ser finalizada.',
  'Se houver erros, você poderá visualizá-los no resumo da importação.',
  'O servidor pode ficar temporariamente indisponível durante o processamento.',
  'O relatório de matrículas deve estar no formato .xlsx.',
  'Registros com dados inconsistentes são ignorados e listados como erros.',
]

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

interface ColumnErrorGroup {
  column: string
  errors: ApiImportErrorDTO[]
}

interface FileValidationResult {
  missingColumns: string[]
  totalRows: number
}

interface GroupedErrors {
  columnGroups: ColumnErrorGroup[]
  validationErrors: ApiImportErrorDTO[]
}

interface ImportErrorState {
  code: string
  hasRollback?: boolean
  message: string
  title: string
}

export function MatriculasImportContent() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [totalRows, setTotalRows] = useState(0)
  const [isDragOver, setIsDragOver] = useState(false)
  const [importSummary, setImportSummary] = useState<ApiImportSummaryDTO | null>(null)
  const [showSummaryModal, setShowSummaryModal] = useState(false)
  const [importError, setImportError] = useState<ImportErrorState | null>(null)
  const [expandedGroups, setExpandedGroups] = useState(() => new Set<string>())

  function toggleGroup(key: string) {
    setExpandedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(key)) {
        next.delete(key)
      } else {
        next.add(key)
      }
      return next
    })
  }

  const startBlocking = useImportBlockStore((state) => state.startBlocking)
  const stopBlocking = useImportBlockStore((state) => state.stopBlocking)

  const {
    completeProgress,
    currentTipIndex,
    importStartTime,
    isUploading,
    startProgress,
    statusText,
    stopProgress,
    uploadProgress,
  } = useImportProgress({
    tips: IMPORT_TIPS,
  })

  // ── Cleanup import block on unmount (safety net for navigation during import) ──

  useEffect(() => {
    return () => {
      stopBlocking()
    }
  }, [stopBlocking])

  // ── Confetti on success ──

  useEffect(() => {
    if (!showSummaryModal) {
      return
    }

    const colors = ['#22c55e', '#16a34a', '#10b981', '#f59e0b', '#3b82f6']
    const sideDefaults = {
      colors,
      decay: 0.9,
      origin: { y: 0.55 },
      spread: 120,
      ticks: 250,
    }

    // Wave 1: big side bursts (80 particles each)
    confetti({
      ...sideDefaults,
      angle: 55,
      origin: { x: 0, y: 0.5 },
      particleCount: 80,
      startVelocity: 45,
    })
    confetti({
      ...sideDefaults,
      angle: 125,
      origin: { x: 1, y: 0.5 },
      particleCount: 80,
      startVelocity: 45,
    })

    // Central burst for extra impact
    confetti({
      angle: 90,
      colors,
      decay: 0.9,
      origin: { x: 0.5, y: 0.55 },
      particleCount: 60,
      spread: 100,
      startVelocity: 55,
      ticks: 200,
    })

    // Wave 2: side follow-up (400ms)
    const timer1 = setTimeout(() => {
      confetti({
        ...sideDefaults,
        angle: 60,
        origin: { x: 0, y: 0.55 },
        particleCount: 50,
        startVelocity: 50,
      })
      confetti({
        ...sideDefaults,
        angle: 120,
        origin: { x: 1, y: 0.55 },
        particleCount: 50,
        startVelocity: 50,
      })
    }, 400)

    // Wave 3: wide gentle tail (800ms)
    const timer2 = setTimeout(() => {
      confetti({
        ...sideDefaults,
        angle: 50,
        origin: { x: 0, y: 0.5 },
        particleCount: 30,
        spread: 160,
        startVelocity: 30,
      })
      confetti({
        ...sideDefaults,
        angle: 130,
        origin: { x: 1, y: 0.5 },
        particleCount: 30,
        spread: 160,
        startVelocity: 30,
      })
    }, 800)

    // eslint-disable-next-line consistent-return
    return () => {
      clearTimeout(timer1)
      clearTimeout(timer2)
    }
  }, [showSummaryModal])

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

    startProgress()
    startBlocking()

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const result = await importMatriculasAction(formData)

      completeProgress()

      if (result.success) {
        if (result.data.importSummary) {
          setImportSummary(result.data.importSummary)

          // Expand all error groups by default
          const { columnGroups } = groupErrors(result.data.importSummary.errors)
          const keys = new Set<string>(['validation'])
          columnGroups.forEach((g) => keys.add(`col:${g.column}`))
          setExpandedGroups(keys)

          setShowSummaryModal(true)
        } else {
          // Fallback: no summary data — toast and redirect
          await new Promise((resolve) => setTimeout(resolve, 800))
          stopBlocking()
          clearSelectedFile()
          router.push(routes.dashboard)
        }
      } else {
        // Show a persistent error state with retry (no toast — the inline UI
        // provides clear feedback including rollback/error code info)
        const formatted = handleApiError(result.error, {
          fallbackMessage: 'Erro ao importar matrículas',
          toast: false,
        })

        let description = formatted.message
        const hasRollback = result.error?.rollback

        if (formatted.code === 'IMPORTACAO_CONCORRENTE') {
          description =
            'Outra importação já está em andamento. Aguarde a conclusão antes de tentar novamente.'
        } else if (hasRollback === true) {
          description = `${formatted.message} A operação foi revertida (rollback) — nenhum dado foi alterado.`
        } else if (hasRollback === false) {
          description = `${formatted.message} A operação foi cancelada antes de qualquer alteração no banco de dados.`
        }

        setImportError({
          code: formatted.code,
          hasRollback,
          message: description,
          title: formatted.title,
        })

        stopProgress()
        stopBlocking()
      }
    } catch (err) {
      stopProgress()
      stopBlocking()

      const apiError = toApiError(err)
      const formatted = handleApiError(apiError, {
        fallbackMessage: 'Erro ao importar matrículas',
        toast: false,
      })

      setImportError({
        code: formatted.code,
        hasRollback: apiError.rollback,
        message: formatted.message,
        title: formatted.title,
      })
    }
  }

  // ── Summary modal ──

  function handleSummaryConfirm() {
    setShowSummaryModal(false)
    setImportSummary(null)
    setImportError(null)
    stopProgress()
    stopBlocking()
    clearSelectedFile()
    router.push(routes.dashboard)
  }

  function handleRetry() {
    setImportError(null)
    // Re-trigger upload with the same file
    handleConfirmImport()
  }

  /**
   * Builds a contextual error description for the import summary modal based
   * on the number of errors found.
   */
  function getSummaryDescription(errorCount: number): string {
    if (errorCount === 0) return 'Todos os dados foram processados com sucesso.'
    return `Importação concluída, mas ${errorCount} ${errorCount === 1 ? 'registro apresentou erro e foi ignorado' : 'registros apresentaram erro e foram ignorados'}.`
  }

  function formatDuration(ms: number): string {
    if (ms < 1_000) return `${ms} ms`
    if (ms < 60_000) return `${(ms / 1_000).toFixed(1)} segundos`
    return `${Math.floor(ms / 60_000)}min ${Math.round((ms % 60_000) / 1_000)}s`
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
      {/* ── Summary Modal ── */}
      <Dialog
        onOpenChange={(open) => {
          // Only allow opening programmatically — prevent dismiss via overlay/Escape
          if (open) setShowSummaryModal(open)
        }}
        open={showSummaryModal}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md" showCloseButton={false}>
          <DialogHeader>
            <div className="mb-1 flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/10">
                <CheckCircle2 className="size-5 text-emerald-500" />
              </div>
              <div>
                <DialogTitle>Importação Concluída</DialogTitle>
                <DialogDescription>
                  {importSummary
                    ? getSummaryDescription(importSummary.errors.length)
                    : 'Todos os dados foram processados com sucesso.'}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {importSummary && (
            <div className="space-y-4">
              {/* Stats grid */}
              <div className="grid grid-cols-2 gap-3">
                <StatCard
                  animatedValue={importSummary.totalRows}
                  color="bg-primary/10 text-primary"
                  delay={0}
                  icon={<FileSpreadsheet className="size-3" />}
                  label="Registros"
                  tooltip="Total de linhas de dados encontradas no arquivo XLSX"
                />
                <StatCard
                  animatedValue={importSummary.processedRows}
                  color="bg-indigo-500/10 text-indigo-500"
                  delay={80}
                  icon={<CheckCircle2 className="size-3" />}
                  label="Processados"
                  tooltip="Linhas efetivamente submetidas ao processamento"
                />
                <StatCard
                  animatedValue={importSummary.successRows}
                  color="bg-emerald-500/10 text-emerald-500"
                  delay={160}
                  icon={<CheckCircle2 className="size-3" />}
                  label="Com Sucesso"
                  tooltip="Registros importados sem erros"
                  valueClassName="text-emerald-600"
                />
                <StatCard
                  animatedValue={importSummary.totalRows - importSummary.successRows}
                  color="bg-destructive/10 text-destructive"
                  delay={240}
                  highlighted={importSummary.totalRows - importSummary.successRows > 0}
                  icon={<AlertTriangle className="size-3" />}
                  label="Com Erro"
                  tooltip="Registros que falharam na validação e foram ignorados"
                  valueClassName={
                    importSummary.totalRows - importSummary.successRows > 0
                      ? 'text-destructive'
                      : 'text-muted-foreground'
                  }
                />
                <StatCard
                  animatedValue={importSummary.coursesCreated}
                  color="bg-amber-500/10 text-amber-500"
                  delay={320}
                  icon={<GraduationCap className="size-3" />}
                  label="Cursos Criados"
                  tooltip="Novos cursos identificados e criados automaticamente durante a importação"
                />
                <StatCard
                  color="bg-sky-500/10 text-sky-500"
                  delay={400}
                  icon={<Timer className="size-3" />}
                  label="Duração"
                  tooltip="Tempo total de processamento da importação"
                  value={formatDuration(importSummary.durationMs)}
                />
              </div>

              {importSummary.errors.length > 0 && (
                <>
                  <Separator
                    className="animate-in fade-in duration-500"
                    style={{ animationDelay: '380ms', animationFillMode: 'both' }}
                  />

                  <div
                    className="animate-in fade-in slide-in-from-bottom-2 space-y-2 duration-500"
                    style={{ animationDelay: '420ms', animationFillMode: 'both' }}
                  >
                    <div className="flex items-center gap-1.5">
                      <ListX className="text-destructive size-4" />
                      <span className="text-xs font-medium">
                        {importSummary.errors.length}{' '}
                        {importSummary.errors.length === 1
                          ? 'erro encontrado'
                          : 'erros encontrados'}
                      </span>
                    </div>

                    {/* Grouped errors */}
                    {(() => {
                      const { columnGroups, validationErrors } = groupErrors(importSummary.errors)

                      return (
                        <div className="max-h-56 space-y-3 overflow-y-auto rounded-lg border p-0">
                          {columnGroups.map((group) => {
                            const key = `col:${group.column}`
                            const isExpanded = expandedGroups.has(key)

                            return (
                              <div key={group.column}>
                                <button
                                  className="bg-muted/30 flex w-full cursor-pointer items-center gap-1.5 border-b px-3 py-1.5 text-left"
                                  onClick={() => toggleGroup(key)}
                                  type="button"
                                >
                                  <ChevronDown
                                    className={`text-muted-foreground size-3 shrink-0 transition-transform duration-200 ${
                                      isExpanded ? '' : '-rotate-90'
                                    }`}
                                  />
                                  <Columns className="text-muted-foreground size-3 shrink-0" />
                                  <span className="text-muted-foreground font-mono text-[10px] font-semibold tracking-wider uppercase">
                                    {group.column}
                                  </span>
                                  <span className="bg-muted-foreground/10 text-muted-foreground ml-auto rounded px-1 py-0.5 text-[10px] font-medium tabular-nums">
                                    {group.errors.length}
                                  </span>
                                </button>

                                <div
                                  className="grid transition-all duration-200 ease-in-out"
                                  style={{
                                    gridTemplateRows: isExpanded ? '1fr' : '0fr',
                                  }}
                                >
                                  <div className="overflow-hidden">
                                    {group.errors.map((error, idx) => (
                                      <ImportErrorRow error={error} key={idx} />
                                    ))}
                                  </div>
                                </div>
                              </div>
                            )
                          })}

                          {validationErrors.length > 0 && (
                            <div>
                              <button
                                className="bg-muted/30 flex w-full cursor-pointer items-center gap-1.5 border-b px-3 py-1.5 text-left"
                                onClick={() => toggleGroup('validation')}
                                type="button"
                              >
                                <ChevronDown
                                  className={`text-muted-foreground size-3 shrink-0 transition-transform duration-200 ${
                                    expandedGroups.has('validation') ? '' : '-rotate-90'
                                  }`}
                                />
                                <AlertTriangle className="text-muted-foreground size-3 shrink-0" />
                                <span className="text-muted-foreground text-[10px] font-semibold tracking-wider uppercase">
                                  Validação
                                </span>
                                <span className="bg-muted-foreground/10 text-muted-foreground ml-auto rounded px-1 py-0.5 text-[10px] font-medium tabular-nums">
                                  {validationErrors.length}
                                </span>
                              </button>

                              <div
                                className="grid transition-all duration-200 ease-in-out"
                                style={{
                                  gridTemplateRows: expandedGroups.has('validation')
                                    ? '1fr'
                                    : '0fr',
                                }}
                              >
                                <div className="overflow-hidden">
                                  {validationErrors.map((error, idx) => (
                                    <ImportErrorRow error={error} key={idx} />
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })()}
                  </div>
                </>
              )}

              <Separator
                className="animate-in fade-in duration-500"
                style={{ animationDelay: '500ms', animationFillMode: 'both' }}
              />

              {/* File info */}
              <div
                className="animate-in fade-in slide-in-from-left-2 flex items-center gap-2 duration-500"
                style={{ animationDelay: '540ms', animationFillMode: 'both' }}
              >
                <FileSpreadsheet className="text-muted-foreground size-4 shrink-0" />
                <span
                  className="text-muted-foreground truncate text-xs"
                  title={importSummary.filename}
                >
                  {importSummary.filename}
                </span>
              </div>
            </div>
          )}

          <DialogFooter
            className="animate-in fade-in duration-500"
            style={{ animationDelay: '620ms', animationFillMode: 'both' }}
          >
            <DialogClose asChild>
              <Button className="w-full gap-2" onClick={handleSummaryConfirm}>
                Ir para Dashboard
                <svg
                  className="size-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
          Após a conclusão, você será <strong>redirecionado ao Dashboard</strong> para acompanhar os
          dados importados.
        </p>
        <p>
          Durante o processamento, o servidor pode ficar{' '}
          <strong>temporariamente indisponível</strong>. Se isso acontecer, aguarde alguns instantes
          e tente novamente.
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
          {importError ? (
            /* ── Error state ── */
            <div className="border-destructive/40 bg-destructive/5 flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-12 transition-colors">
              <div className="bg-destructive/10 mb-4 flex size-12 items-center justify-center rounded-full">
                <AlertTriangle className="text-destructive size-6" />
              </div>

              <p className="mb-1 text-center text-sm font-medium">{importError.title}</p>
              <p className="text-muted-foreground mb-5 max-w-xs text-center text-xs">
                {importError.message}
              </p>

              {/* Rollback badge */}
              {importError.hasRollback !== undefined && (
                <div
                  className={`mb-4 flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium ${
                    importError.hasRollback
                      ? 'bg-amber-500/10 text-amber-600'
                      : 'bg-muted-foreground/10 text-muted-foreground'
                  }`}
                >
                  <svg
                    className="size-3"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                  {importError.hasRollback
                    ? 'Rollback executado — dados revertidos'
                    : 'Operação cancelada — sem alterações'}
                </div>
              )}

              <div className="flex items-center gap-2">
                <Button className="gap-1.5 text-xs" onClick={handleRetry} size="sm">
                  <RefreshCw className="size-3.5" />
                  Tentar novamente
                </Button>
                <Button
                  className="gap-1.5 text-xs"
                  onClick={() => {
                    setImportError(null)
                    clearSelectedFile()
                  }}
                  size="sm"
                  variant="ghost"
                >
                  <X className="size-3" />
                  Descartar
                </Button>
              </div>
            </div>
          ) : isUploading ? (
            <ImportProgressBar
              currentTipIndex={currentTipIndex}
              fileName={selectedFile?.name}
              progress={uploadProgress}
              startTime={importStartTime}
              statusText={statusText}
              tips={IMPORT_TIPS}
            />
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
                            Esta ação <strong>apagará todos os dados de estudantes</strong>. Deseja
                            realmente continuar?
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel size="sm">Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleConfirmImport}
                            size="sm"
                            variant="destructive"
                          >
                            Iniciar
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

// ── Animated counter ──

function AnimatedNumber({ className, value }: { className?: string; value: number }) {
  const [displayValue, setDisplayValue] = useState(0)

  useEffect(() => {
    if (value === 0) return

    const duration = 800
    const startTime = performance.now()

    function animate(currentTime: number) {
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / duration, 1)
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayValue(Math.round(value * eased))

      if (progress < 1) {
        requestAnimationFrame(animate)
      } else {
        setDisplayValue(value)
      }
    }

    requestAnimationFrame(animate)
  }, [value])

  return <span className={className}>{displayValue.toLocaleString('pt-BR')}</span>
}

// ── Stats card with icon and color ──

function groupErrors(errors: ApiImportErrorDTO[]): GroupedErrors {
  const columnMap = new Map<string, ApiImportErrorDTO[]>()
  const validationErrors: ApiImportErrorDTO[] = []

  for (const error of errors) {
    if (error.column) {
      const existing = columnMap.get(error.column)
      if (existing) {
        existing.push(error)
      } else {
        columnMap.set(error.column, [error])
      }
    } else {
      validationErrors.push(error)
    }
  }

  const columnGroups: ColumnErrorGroup[] = []
  for (const [column, errs] of columnMap) {
    columnGroups.push({ column, errors: errs })
  }

  return { columnGroups, validationErrors }
}

function ImportErrorRow({ error }: { error: ApiImportErrorDTO }) {
  return (
    <TooltipProvider>
      <div className="border-b px-3 py-2.5 last:border-b-0">
        <div className="mb-1 flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="bg-destructive/10 text-destructive flex h-5 w-10 shrink-0 cursor-default items-center justify-center rounded text-[10px] font-bold">
                {error.rowNumber}
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">Linha {error.rowNumber} do arquivo</TooltipContent>
          </Tooltip>

          <span className="text-xs leading-tight font-medium">{error.error}</span>
        </div>

        <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]">
          {error.registration && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="cursor-default font-mono">{error.registration}</span>
              </TooltipTrigger>
              <TooltipContent side="top">Matrícula do estudante</TooltipContent>
            </Tooltip>
          )}
          {error.studentName && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="cursor-default">{error.studentName}</span>
              </TooltipTrigger>
              <TooltipContent side="top">Nome do estudante</TooltipContent>
            </Tooltip>
          )}
          {error.column && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-muted-foreground/60 cursor-default">
                  Coluna: <span className="font-mono">{error.column}</span>
                </span>
              </TooltipTrigger>
              <TooltipContent side="top">Coluna onde o erro ocorreu</TooltipContent>
            </Tooltip>
          )}
          {error.value && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="text-muted-foreground/60 cursor-default">
                  Valor:{' '}
                  <span className="font-mono">
                    {error.value.length > 40 ? `${error.value.slice(0, 40)}...` : error.value}
                  </span>
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs break-all" side="top">
                {error.value.length > 40 ? `Valor informado: ${error.value}` : 'Valor informado'}
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </TooltipProvider>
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

function StatCard({
  animatedValue,
  color,
  delay = 0,
  highlighted,
  icon,
  label,
  tooltip,
  value,
  valueClassName,
  valueSuffix,
}: {
  animatedValue?: number
  color: string
  delay?: number
  highlighted?: boolean
  icon: React.ReactNode
  label: string
  tooltip?: string
  value?: string
  valueClassName?: string
  valueSuffix?: string
}) {
  return (
    <div
      className={`animate-in fade-in slide-in-from-bottom-3 space-y-0.5 rounded-lg px-3 py-2.5 duration-500 ${
        highlighted ? 'bg-destructive/5 border-destructive/20 border' : 'bg-muted/40'
      }`}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      <div className="mb-1.5 flex items-center gap-1.5">
        <div className={`flex size-5 shrink-0 items-center justify-center rounded ${color}`}>
          {icon}
        </div>
        <span className="text-muted-foreground text-[10px] font-medium tracking-wider uppercase">
          {label}
        </span>
        {tooltip && (
          <span
            className="text-muted-foreground/30 hover:text-muted-foreground/70 ml-auto inline-flex size-3.5 shrink-0 items-center justify-center rounded-full transition-colors"
            title={tooltip}
          >
            <svg
              className="size-3"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4" />
              <path d="M12 8h.01" />
            </svg>
          </span>
        )}
      </div>
      <p className={`text-base font-semibold tabular-nums ${valueClassName ?? ''}`}>
        {animatedValue !== undefined ? <AnimatedNumber value={animatedValue} /> : value}
        {valueSuffix && (
          <span className="text-muted-foreground ml-0.5 text-xs font-normal">{valueSuffix}</span>
        )}
      </p>
    </div>
  )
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
