import { FadeIn } from '@/components/ui/fade-in'
import { PageHeader } from '@/components/ui/page-header'
import { Skeleton } from '@/components/ui/skeleton'

export default function ManutencaoLoading() {
  return (
    <div className="space-y-6">
      <PageHeader description="Operações avançadas do sistema" title="Manutenção" />

      {/* Observation Card Skeleton */}
      <FadeIn delay={50}>
        <div className="rounded-xl border p-4">
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-11/12" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-3/4" />
          </div>
        </div>
      </FadeIn>

      {/* Action Cards Skeleton — 3 cards in a grid */}
      <FadeIn delay={100}>
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div className="rounded-xl border p-5" key={i}>
              <div className="flex items-center gap-3 pb-3">
                <Skeleton className="size-9 rounded-lg" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
              <Skeleton className="mt-3 h-9 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </FadeIn>
    </div>
  )
}
