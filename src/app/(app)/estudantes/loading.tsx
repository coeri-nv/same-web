import { Skeleton } from '@/components/ui/skeleton'

export default function StudentsLoading() {
  return (
    <div className="space-y-6">
      {/* Page Header Skeleton */}
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-36" />
        <Skeleton className="h-4 w-72" />
      </div>

      {/* Stats Cards Skeleton — matches 9 stats cards grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-5">
        {Array.from({ length: 9 }).map((_, i) => (
          <div className="rounded-xl border p-4" key={i}>
            <div className="flex items-center justify-between pb-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="size-7 rounded-lg" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
        ))}
      </div>

      {/* Filters Skeleton — search + curso + situação + período */}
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

        {/* Situação filter (extraFilters) */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3 w-16" />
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
      </div>

      {/* Export Button Skeleton */}
      <div className="flex items-center justify-end">
        <Skeleton className="h-8 w-32 rounded-lg" />
      </div>

      {/* Table Skeleton */}
      <div className="rounded-xl border">
        {/* Table Header — 7 columns */}
        <div className="flex items-center gap-4 border-b px-4 py-3">
          {Array.from({ length: 7 }).map((_, i) => (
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
            <Skeleton className="h-3.5 w-28 flex-1" />
            <Skeleton className="h-3.5 w-28 flex-1" />
            <Skeleton className="h-8 w-8 flex-1 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  )
}
