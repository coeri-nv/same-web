import { Skeleton } from '@/components/ui/skeleton'

export default function TrancamentosLoading() {
  return (
    <div className="space-y-6">
      {/* Page Header Skeleton */}
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-4 w-72" />
      </div>

      {/* Stats Cards Skeleton — 4 cards: Total, Ativos, Expirando, Expirados */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div className="rounded-xl border p-4" key={i}>
            <div className="flex items-center gap-3">
              <Skeleton className="size-9 rounded-lg" />
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-6 w-10" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters Skeleton — search + curso + período + semestre início + status */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* Nome filter */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3 w-10" />
          </div>
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>

        {/* Curso filter */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3 w-12" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>

        {/* Período filter */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>

        {/* Início do Trancamento filter */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>

        {/* Status filter */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3 w-14" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </div>

      {/* Export Button Skeleton */}
      <div className="flex items-center justify-end">
        <Skeleton className="h-8 w-32 rounded-lg" />
      </div>

      {/* Table Skeleton — 8 columns */}
      <div className="rounded-xl border">
        {/* Table Header */}
        <div className="flex items-center gap-4 border-b px-4 py-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton className="h-4 flex-1" key={i} />
          ))}
        </div>

        {/* Table Rows */}
        {Array.from({ length: 6 }).map((_, rowIdx) => (
          <div
            className="flex items-center gap-4 border-b px-4 py-3.5 last:border-b-0"
            key={rowIdx}
          >
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-44" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="h-3.5 w-36 flex-1" />
            <Skeleton className="h-5 w-20 flex-1 rounded-full" />
            <Skeleton className="h-3.5 w-28 flex-1" />
            <Skeleton className="h-3.5 w-24 flex-1" />
            <Skeleton className="h-3.5 w-24 flex-1" />
            <Skeleton className="h-3.5 w-20 flex-1" />
            <Skeleton className="h-8 w-8 flex-1 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  )
}
