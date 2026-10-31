import { Skeleton } from '@/components/ui/skeleton'

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-36" />
        <Skeleton className="h-4 w-72" />
      </div>

      {/* ============================== MATRÍCULAS ============================== */}
      <SectionHeadingSkeleton />

      {/* Stats Cards — 7 cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 2xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => (
          <div className="rounded-xl border p-4" key={i}>
            <div className="flex items-center justify-between pb-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="size-7 rounded-lg" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-7 w-16" />
            </div>
          </div>
        ))}
      </div>

      {/* Gráficos 2 a 2 (Situação + Duração) */}
      <div className="grid gap-6 md:grid-cols-2">
        <ChartCardSkeleton />
        <ChartCardSkeleton />
      </div>

      {/* Gráficos 2 a 2 (Por Curso + Integralização) */}
      <div className="grid gap-6 md:grid-cols-2">
        <ChartCardSkeleton />
        <ChartCardSkeleton />
      </div>

      {/* Recent Students Table */}
      <div className="rounded-xl border">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-7 w-20 rounded-md" />
        </div>
        <div>
          {/* Table Header */}
          <div className="flex items-center gap-4 border-b px-4 py-3">
            <Skeleton className="h-3.5 flex-1" />
            <Skeleton className="h-3.5 w-32 flex-1" />
            <Skeleton className="h-3.5 w-20 flex-1" />
            <Skeleton className="h-3.5 w-28 flex-1" />
            <Skeleton className="size-8" />
          </div>
          {/* Table Rows */}
          {Array.from({ length: 5 }).map((_, rowIdx) => (
            <div
              className="flex items-center gap-4 border-b px-4 py-3.5 last:border-b-0"
              key={rowIdx}
            >
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-3.5 w-32 flex-1" />
              <Skeleton className="h-5 w-20 flex-1 rounded-full" />
              <Skeleton className="h-3.5 w-24 flex-1" />
              <Skeleton className="size-8 rounded-lg" />
            </div>
          ))}
        </div>
      </div>

      {/* ============================= FREQUÊNCIAS ============================= */}
      <SectionHeadingSkeleton />

      <WidgetSkeleton itens={4} />

      {/* ============================== ESTÁGIOS ============================== */}
      <SectionHeadingSkeleton />

      <WidgetSkeleton itens={4} />

      {/* Donuts (Prazo + Situação) */}
      <div className="grid gap-6 md:grid-cols-2">
        <ChartCardSkeleton />
        <ChartCardSkeleton />
      </div>

      {/* Barras (Tipo + Curso) */}
      <div className="grid gap-6 md:grid-cols-2">
        <ChartCardSkeleton />
        <ChartCardSkeleton />
      </div>

      {/* Área — Estágios por Mês de Início (largura total) */}
      <ChartCardSkeleton />
    </div>
  )
}

/** Card de gráfico com cabeçalho + área reservada. */
function ChartCardSkeleton({ height = 'h-45' }: { height?: string }) {
  return (
    <div className="rounded-xl border">
      <div className="border-b px-4 py-3">
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="p-4">
        <Skeleton className={`${height} w-full rounded-lg`} />
      </div>
    </div>
  )
}

/** Título de seção espelhando o SectionHeading do dashboard-content. */
function SectionHeadingSkeleton() {
  return (
    <div className="border-b pb-3">
      <div className="flex items-center gap-3">
        <Skeleton className="size-8 rounded-lg" />
        <div className="min-w-0 space-y-1.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3 w-64" />
        </div>
      </div>
    </div>
  )
}

/** Widget tipo widget de dashboard (título + N resultados em colunas). */
function WidgetSkeleton({ itens }: { itens: number }) {
  return (
    <div className="rounded-xl border">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2">
          <Skeleton className="size-4 rounded" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="size-3 rounded-full" />
        </div>
        <Skeleton className="h-7 w-24 rounded-md" />
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: itens }).map((_, i) => (
          <div className="flex items-center gap-3" key={i}>
            <Skeleton className="size-10 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
