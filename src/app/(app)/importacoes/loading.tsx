import { Skeleton } from '@/components/ui/skeleton'

export default function ImportacoesLoading() {
  return (
    <div className="space-y-6">
      {/* Page Header Skeleton */}
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-4 w-80" />
      </div>

      {/* Tabs Skeleton */}
      <div className="space-y-4">
        <div className="flex items-center gap-1">
          <Skeleton className="h-9 w-44 rounded-lg" />
          <Skeleton className="h-9 w-44 rounded-lg" />
        </div>

        {/* Observation Card Skeleton */}
        <div className="rounded-lg border p-4">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-11/12" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-3/4" />
          </div>
        </div>

        {/* Upload Card Skeleton */}
        <div className="rounded-xl border">
          <div className="space-y-1.5 border-b px-6 py-4">
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-3 w-96" />
          </div>
          <div className="p-6">
            <div className="border-muted-foreground/25 flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-12">
              <Skeleton className="mb-4 size-12 rounded-full" />
              <Skeleton className="mb-1 h-4 w-56" />
              <Skeleton className="mb-4 h-3 w-72" />
              <Skeleton className="mb-4 h-3 w-52" />
              <Skeleton className="h-9 w-44 rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
