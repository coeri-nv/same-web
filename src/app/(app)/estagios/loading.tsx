import { Skeleton } from '@/components/ui/skeleton'

/** Larguras aproximadas dos rótulos da TabsList real (Geral … Carga Horária). */
const TAB_WIDTHS = ['w-20', 'w-24', 'w-36', 'w-32', 'w-28', 'w-40', 'w-32', 'w-32']

/**
 * Colunas da tabela da aba Geral (13), com a mesma visibilidade responsiva das
 * colunas reais (hidden sm/md/lg/xl/2xl:table-cell).
 */
const TABLE_COLUMN_WIDTHS = [
  'flex-1',
  'hidden w-20 xl:block',
  'hidden w-32 md:block',
  'hidden w-20 md:block',
  'w-24',
  'w-20',
  'hidden w-32 lg:block',
  'hidden w-40 2xl:block',
  'hidden w-24 sm:block',
  'hidden w-20 sm:block',
  'hidden w-24 lg:block',
  'hidden w-20 lg:block',
  'hidden w-20 xl:block',
]

export default function EstagiosLoading() {
  return (
    <div className="space-y-6">
      {/* Page Header Skeleton */}
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-96" />
      </div>

      {/* Tabs Skeleton — 8 tabs with icons, horizontal scroll like the real TabsList */}
      <div className="no-scrollbar mb-4 flex w-full flex-nowrap items-center gap-2 overflow-x-auto sm:w-fit">
        {TAB_WIDTHS.map((width, i) => (
          <div className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5" key={i}>
            <Skeleton className="size-3.5 shrink-0 rounded-sm" />
            <Skeleton className={`h-3 ${width}`} />
          </div>
        ))}
      </div>

      {/* Stats Cards Skeleton — 7 cards (xl:grid-cols-7 like the real grid) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => (
          <div className="rounded-xl border p-5" key={i}>
            <div className="flex items-start justify-between">
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-8 w-10" />
                <Skeleton className="h-3 w-full" />
              </div>
              <Skeleton className="size-9 shrink-0 rounded-lg" />
            </div>
          </div>
        ))}
      </div>

      {/* Filters Skeleton — nome + curso + prazo + situação + tipo */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* Nome filter */}
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Skeleton className="size-3.5 shrink-0 rounded" />
            <Skeleton className="h-3 w-10" />
          </div>
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>

        {/* Curso, Prazo, Situação e Tipo */}
        {['w-12', 'w-12', 'w-16', 'w-10'].map((labelWidth, i) => (
          <div className="flex min-w-0 flex-col gap-1.5" key={i}>
            <div className="flex items-center gap-1.5 px-1">
              <Skeleton className="size-3.5 shrink-0 rounded" />
              <Skeleton className={`h-3 ${labelWidth}`} />
            </div>
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        ))}
      </div>

      {/* Export Button Skeleton */}
      <div className="flex items-center justify-end">
        <Skeleton className="h-8 w-32 rounded-lg" />
      </div>

      {/* Table Skeleton — 13 columns */}
      <div className="rounded-xl border">
        {/* Table Header — 13 columns */}
        <div className="flex items-center gap-4 border-b px-4 py-3">
          {TABLE_COLUMN_WIDTHS.map((width, i) => (
            <Skeleton className={`h-4 ${width}`} key={i} />
          ))}
        </div>

        {/* Table Rows */}
        {Array.from({ length: 6 }).map((_, rowIdx) => (
          <div
            className="flex items-center gap-4 border-b px-4 py-3.5 last:border-b-0"
            key={rowIdx}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="hidden h-3.5 w-20 xl:block" />
            <Skeleton className="hidden h-3.5 w-32 md:block" />
            <Skeleton className="hidden h-5 w-20 rounded-full md:block" />
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="hidden h-3.5 w-32 lg:block" />
            <Skeleton className="hidden h-3.5 w-40 2xl:block" />
            <Skeleton className="hidden h-3.5 w-24 sm:block" />
            <Skeleton className="hidden h-3.5 w-20 sm:block" />
            <Skeleton className="hidden h-3.5 w-24 lg:block" />
            <Skeleton className="hidden h-3.5 w-20 lg:block" />
            <Skeleton className="hidden h-5 w-12 rounded-full xl:block" />
          </div>
        ))}
      </div>
    </div>
  )
}
