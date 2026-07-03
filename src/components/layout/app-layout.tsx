'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { Header } from '@/components/layout/header'
import { Sidebar } from '@/components/layout/sidebar'
import { routes } from '@/config/routes'
import { useSystemStore } from '@/stores/system-store'

interface AppLayoutProps {
  children: React.ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const isSystemUnavailable = useSystemStore((state) => state.isSystemUnavailable)

  useEffect(() => {
    if (isSystemUnavailable && pathname !== routes.sistemaIndisponivel) {
      router.replace(routes.sistemaIndisponivel)
    }
  }, [isSystemUnavailable, pathname, router])

  return (
    <div className="flex min-h-screen">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex flex-1 flex-col">
        <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}
