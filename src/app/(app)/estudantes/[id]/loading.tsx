import { Skeleton } from '@/components/ui/skeleton'

export default function StudentProfileLoading() {
  return (
    <div className="space-y-6">
      {/* Back button Skeleton */}
      <Skeleton className="h-8 w-32 rounded-lg" />

      {/* Profile header Skeleton */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {/* Avatar */}
          <Skeleton className="size-14 rounded-full" />

          <div className="space-y-2">
            {/* Name + Badge */}
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            {/* Social name */}
            <Skeleton className="h-4 w-36" />
            {/* Matrícula code */}
            <Skeleton className="h-3.5 w-32" />
          </div>
        </div>
      </div>

      {/* Two-column layout Skeleton */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Personal Info Card */}
        <div className="rounded-xl border">
          {/* Card Header */}
          <div className="flex items-center gap-2 border-b px-6 py-4">
            <Skeleton className="size-4 rounded" />
            <Skeleton className="h-4 w-40" />
          </div>
          {/* Card Content */}
          <div className="space-y-4 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div className="flex items-start gap-3" key={i}>
                <Skeleton className="mt-0.5 size-4 rounded" />
                <div className="min-w-0 flex-1 space-y-1">
                  <Skeleton className="h-3 w-20" />
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-44" />
                    {i === 2 && <Skeleton className="size-7 shrink-0 rounded" />}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dados Cadastrais Card */}
        <div className="rounded-xl border">
          {/* Card Header */}
          <div className="flex items-center gap-2 border-b px-6 py-4">
            <Skeleton className="size-4 rounded" />
            <Skeleton className="h-4 w-36" />
          </div>
          {/* Card Content */}
          <div className="space-y-4 p-6">
            {/* Matrícula row */}
            <div className="flex items-start gap-3">
              <Skeleton className="mt-0.5 size-4 rounded" />
              <div className="min-w-0 flex-1 space-y-1">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-4 w-24" />
              </div>
            </div>
            {/* Curso row */}
            <div className="flex items-start gap-3">
              <Skeleton className="mt-0.5 size-4 rounded" />
              <div className="min-w-0 flex-1 space-y-1">
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-4 w-56" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Frequências Section Card */}
      <div className="rounded-xl border">
        {/* Card Header */}
        <div className="flex items-center gap-2 border-b px-6 py-4">
          <Skeleton className="size-4 rounded" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="size-3 rounded-full" />
        </div>

        {/* Card Content */}
        <div className="space-y-4 p-6">
          {/* Summary pills */}
          <div className="grid gap-2 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div className="bg-muted/30 rounded-lg border px-3 py-2" key={i}>
                <Skeleton className="h-2.5 w-14" />
                <Skeleton className="mt-1 h-5 w-10" />
              </div>
            ))}
          </div>

          {/* Records table */}
          <div className="rounded-lg border">
            <div className="flex items-center gap-4 border-b px-3 py-2">
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton className="h-3 w-16 flex-1" key={i} />
              ))}
            </div>
            {Array.from({ length: 3 }).map((_, rowIdx) => (
              <div
                className="flex items-center gap-4 border-b px-3 py-2.5 last:border-b-0"
                key={rowIdx}
              >
                <div className="min-w-0 flex-1">
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-3 w-12 flex-1" />
                <Skeleton className="hidden h-3 w-20 flex-1 sm:block" />
                <Skeleton className="h-3 w-12 flex-1" />
                <Skeleton className="h-3 w-12 flex-1" />
                <Skeleton className="hidden h-3 w-12 flex-1 sm:block" />
                <Skeleton className="h-5 w-20 flex-1 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Matrículas Section Card */}
      <div className="rounded-xl border">
        {/* Card Header */}
        <div className="flex items-center gap-2 border-b px-6 py-4">
          <Skeleton className="size-4 rounded" />
          <Skeleton className="h-4 w-24" />
        </div>

        {/* Card Content */}
        <div className="space-y-6 p-6">
          {/* Enrollment info header */}
          <div className="bg-muted/20 rounded-lg border px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full" />
                <div className="space-y-1">
                  <Skeleton className="h-4 w-64" />
                  <Skeleton className="h-3 w-44" />
                </div>
              </div>
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
          </div>

          {/* Key dates grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5" key={i}>
                <Skeleton className="size-4 shrink-0 rounded" />
                <div className="space-y-1">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>

          {/* Academic Progress */}
          <div className="space-y-4">
            {/* Header + Badge */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Skeleton className="size-3.5 rounded" />
                <Skeleton className="h-3.5 w-40" />
              </div>
              <Skeleton className="h-5 w-28 rounded-full" />
            </div>

            {/* Integralization bar */}
            <Skeleton className="h-4 w-full rounded-full" />

            {/* TCC, Estágio, Atividades */}
            <div className="grid gap-4 sm:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div className="rounded-xl border" key={i}>
                  <div className="space-y-2 p-4">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Separator */}
          <div className="border-t" />

          {/* Additional info */}
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div className="flex gap-1" key={i}>
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3.5 w-16" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
