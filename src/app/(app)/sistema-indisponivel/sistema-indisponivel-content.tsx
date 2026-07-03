'use client'

import { AlertTriangle, RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FadeIn } from '@/components/ui/fade-in'
import { routes } from '@/config/routes'
import { useSystemStore } from '@/stores/system-store'

export function SistemaIndisponivelContent() {
  const router = useRouter()
  const isSystemUnavailable = useSystemStore((state) => state.isSystemUnavailable)

  useEffect(() => {
    if (!isSystemUnavailable) {
      router.replace(routes.dashboard)
    }
  }, [isSystemUnavailable, router])

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <FadeIn>
        <Card className="max-w-lg">
          <CardHeader>
            <div className="mb-4 flex justify-center">
              <div className="bg-destructive/10 flex h-16 w-16 items-center justify-center rounded-full">
                <AlertTriangle className="text-destructive h-8 w-8" />
              </div>
            </div>
            <CardTitle className="text-center text-lg">Sistema Indisponível</CardTitle>
            <CardDescription className="text-center text-xs">
              O sistema está passando por uma atualização de dados e encontra-se temporariamente
              indisponível.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-muted/50 rounded-lg p-4 text-xs leading-relaxed">
              <p className="mb-2 font-medium">Durante este período:</p>
              <ul className="text-muted-foreground list-outside list-disc space-y-1 pl-4">
                <li>
                  O <strong>sistema está temporariamente indisponível</strong> para garantir a
                  integridade dos dados durante o processamento.
                </li>
                <li>
                  As <strong>configurações</strong> realizadas anteriormente serão preservadas.
                </li>
                <li>
                  Após a conclusão, o <strong>sistema voltará ao funcionamento normal</strong>{' '}
                  automaticamente.
                </li>
              </ul>
            </div>

            <div className="text-muted-foreground flex items-center justify-center gap-2 text-xs">
              <RefreshCw className="size-4 animate-spin" />
              <span>
                A única ação necessária é <strong>aguardar</strong> o processamento ser concluído.
              </span>
            </div>
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  )
}
