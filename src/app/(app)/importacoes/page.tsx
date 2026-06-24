'use client'

import { AlertCircle, CheckCircle2, FileSpreadsheet, Loader2, Upload } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { importHistory } from '@/lib/mocks/imports'

const statusStyles: Record<string, string> = {
  Concluído: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  'Em andamento': 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  Erro: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
}

const statusIcons: Record<string, React.ReactNode> = {
  Concluído: <CheckCircle2 className="h-3.5 w-3.5" />,
  'Em andamento': <Loader2 className="h-3.5 w-3.5 animate-spin" />,
  Erro: <AlertCircle className="h-3.5 w-3.5" />,
}

export default function ImportacoesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Importações</h2>
        <p className="text-muted-foreground text-sm">
          Gerenciamento de importação de dados estudantis
        </p>
      </div>

      {/* Upload area */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Upload de Arquivo</CardTitle>
          <CardDescription className="text-xs">
            Arraste um arquivo .xlsx ou clique para selecionar
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border-muted-foreground/25 bg-muted/10 hover:border-muted-foreground/40 hover:bg-muted/20 flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-12 transition-colors">
            <div className="bg-primary/10 mb-4 flex h-12 w-12 items-center justify-center rounded-full">
              <Upload className="text-primary h-6 w-6" />
            </div>
            <p className="mb-1 text-sm font-medium">Arraste seu arquivo aqui</p>
            <p className="text-muted-foreground mb-4 text-xs">
              Formatos aceitos: .xlsx, .xls, .csv
            </p>
            <Button className="gap-2 text-xs" disabled size="sm" variant="outline">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Selecionar Arquivo
            </Button>
            <p className="text-muted-foreground mt-3 text-[10px]">
              A funcionalidade de upload estará disponível após integração com o backend.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Import history */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Histórico de Importações</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Arquivo</TableHead>
                <TableHead className="text-xs">Data</TableHead>
                <TableHead className="hidden text-xs sm:table-cell">Registros</TableHead>
                <TableHead className="text-xs">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {importHistory.slice(0, 5).map((record) => (
                <TableRow key={record.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="text-muted-foreground h-3.5 w-3.5" />
                      <span className="text-xs font-medium">{record.arquivo}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">{record.data}</TableCell>
                  <TableCell className="text-muted-foreground hidden text-xs sm:table-cell">
                    {record.quantidade_registros}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={`flex w-fit items-center gap-1 ${statusStyles[record.status] || ''}`}
                      variant="secondary"
                    >
                      {statusIcons[record.status]}
                      {record.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
