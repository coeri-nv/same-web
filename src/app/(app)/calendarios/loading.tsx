import { Skeleton } from '@/components/ui/skeleton'

export default function CalendariosLoading() {
  return (
    <div className="space-y-6">
      {/* Page Header Skeleton */}
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-4 w-72" />
      </div>

      {/* Stats Cards Skeleton — matches 4 cards grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div className="rounded-xl border p-5" key={i}>
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <Skeleton className="h-3.5 w-14" />
                <Skeleton className="h-8 w-10" />
                <Skeleton className="h-3 w-36" />
              </div>
              <Skeleton className="size-9 rounded-lg" />
            </div>
          </div>
        ))}
      </div>

      {/* Filters Skeleton */}
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-9 w-64 rounded-lg" />
        <Skeleton className="h-9 w-44 rounded-lg" />
      </div>

      {/* Export Button Skeleton */}
      <div className="flex items-center justify-end">
        <Skeleton className="h-8 w-32 rounded-lg" />
      </div>

      {/* Table Skeleton */}
      <div className="rounded-xl border">
        {/* Table Header */}
        <div className="flex items-center gap-4 border-b px-4 py-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton className="h-4 flex-1" key={i} />
          ))}
        </div>

        {/* Table Rows */}
        {Array.from({ length: 6 }).map((_, rowIdx) => (
          <div
            className="flex items-center gap-4 border-b px-4 py-3.5 last:border-b-0"
            key={rowIdx}
          >
            <Skeleton className="h-3.5 w-32 flex-1" />
            <Skeleton className="h-5 w-24 flex-1 rounded-full" />
            <Skeleton className="h-3.5 w-28 flex-1" />
            <Skeleton className="h-3.5 w-28 flex-1" />
            <Skeleton className="h-3.5 w-16 flex-1" />
          </div>
        ))}
      </div>
    </div>
  )
}
