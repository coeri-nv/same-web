import { AppLayout } from '@/components/layout/app-layout'
import { Toaster } from '@/components/ui/sonner'

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppLayout>{children}</AppLayout>
      <Toaster />
    </>
  )
}
