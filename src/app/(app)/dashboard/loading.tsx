import { Skeleton } from '@/components/ui/skeleton'

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      {/* Page Header Skeleton */}
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-36" />
        <Skeleton className="h-4 w-72" />
      </div>

      {/* Student Stats Cards Skeleton — 6 cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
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

      {/* Course Stats Cards Skeleton — 2 cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div className="rounded-xl border p-4" key={`course-${i}`}>
            <div className="flex items-center justify-between pb-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="size-7 rounded-lg" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-7 w-12" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        ))}
      </div>

      {/* Pie Charts Skeleton — 2 side by side */}
      <div className="grid gap-6 md:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div className="rounded-xl border" key={`pie-${i}`}>
            <div className="border-b px-4 py-3">
              <Skeleton className="h-4 w-40" />
            </div>
            <div className="p-4">
              <Skeleton className="h-45 w-full rounded-lg" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts Skeleton — 2 side by side (bar + bar) */}
      <div className="grid gap-6 md:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div className="rounded-xl border" key={`chart-${i}`}>
            <div className="border-b px-4 py-3">
              <Skeleton className="h-4 w-40" />
            </div>
            <div className="p-4">
              <Skeleton className="h-45 w-full rounded-lg" />
            </div>
          </div>
        ))}
      </div>

      {/* Frequencias Widget Skeleton — 4 stats */}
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
          {Array.from({ length: 4 }).map((_, i) => (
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

      {/* Recent Students Table Skeleton */}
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
    </div>
  )
}
