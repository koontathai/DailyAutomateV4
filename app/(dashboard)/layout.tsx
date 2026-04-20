import { auth } from '@/lib/auth/config'
import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session) {
    redirect('/login')
  }

  return (
    <div className='flex min-h-screen bg-background'>
      <Sidebar />
      <div className='flex flex-1 flex-col'>
        <Topbar />
        <main className='flex-1'>{children}</main>
      </div>
    </div>
  )
}
