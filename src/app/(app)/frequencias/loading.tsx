import { Skeleton } from '@/components/ui/skeleton'

export default function FrequenciasLoading() {
  return (
    <div className="space-y-6">
      {/* Page Header Skeleton */}
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-96" />
      </div>

      {/* Tabs Skeleton — 6 tabs with icons, horizontal scroll like the real TabsList */}
      <div className="no-scrollbar mb-4 flex w-full flex-nowrap items-center gap-2 overflow-x-auto sm:w-fit">
        {Array.from({ length: 6 }).map((_, i) => (
          <div className="flex h-9 w-28 items-center gap-1.5 rounded-lg border px-2.5" key={i}>
            <Skeleton className="size-3.5 shrink-0 rounded-sm" />
            <Skeleton className="h-3 flex-1" />
          </div>
        ))}
      </div>

      {/* Stats Cards Skeleton — 5 cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div className="rounded-xl border p-5" key={i}>
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-8 w-10" />
                <Skeleton className="h-3 w-36" />
              </div>
              <Skeleton className="size-9 rounded-lg" />
            </div>
          </div>
        ))}
      </div>

      {/* Filters Skeleton — nome + curso + disciplina + classe + professor + situação + período */}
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

        {/* Disciplina filter */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>

        {/* Classe filter */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3 w-14" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>

        {/* Professor filter */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>

        {/* Situação UC filter */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>

        {/* Período de entrada filter */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </div>

      {/* Export Button Skeleton */}
      <div className="flex items-center justify-end">
        <Skeleton className="h-8 w-32 rounded-lg" />
      </div>

      {/* Table Skeleton — 10 columns (Geral) */}
      <div className="rounded-xl border">
        {/* Table Header — 10 columns */}
        <div className="flex items-center gap-4 border-b px-4 py-3">
          {Array.from({ length: 10 }).map((_, i) => (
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
            <Skeleton className="h-3.5 w-16 flex-1" />
            <Skeleton className="h-3.5 w-28 flex-1" />
            <Skeleton className="h-3.5 w-16 flex-1" />
            <Skeleton className="h-3.5 w-16 flex-1" />
            <Skeleton className="h-3.5 w-16 flex-1" />
            <Skeleton className="h-3.5 w-16 flex-1" />
            <Skeleton className="h-5 w-24 flex-1 rounded-full" />
            <Skeleton className="size-8 flex-1 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  )
}
