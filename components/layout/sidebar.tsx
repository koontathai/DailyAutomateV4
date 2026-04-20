'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { signOut, useSession } from 'next-auth/react'
import {
  LayoutDashboard,
  ListTodo,
  Variable,
  ScrollText,
  Users,
  Settings,
  LogOut,
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'งาน (Jobs)', href: '/jobs', icon: ListTodo },
  { name: 'ตัวแปรระบบ', href: '/variables', icon: Variable },
  { name: 'Logs', href: '/logs', icon: ScrollText },
  { name: 'ผู้ใช้งาน', href: '/admin/users', icon: Users, adminOnly: true },
  { name: 'ตั้งค่า', href: '/admin/settings', icon: Settings, adminOnly: true },
]

export function Sidebar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const user = session?.user as { role?: string } | undefined

  return (
    <aside className='flex flex-col w-64 border-r bg-card'>
      <div className='p-4 border-b'>
        <h1 className='text-lg font-bold'>DailyAutomate V4</h1>
        <p className='text-sm text-muted-foreground'>Job Scheduler</p>
      </div>

      <nav className='flex-1 p-4 space-y-1'>
        {navigation.map((item) => {
          if (item.adminOnly && user?.role !== 'admin') {
            return null
          }

          const isActive = pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(item.href))

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              <item.icon className='h-4 w-4' />
              {item.name}
            </Link>
          )
        })}
      </nav>

      <div className='p-4 border-t'>
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className='flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors'
        >
          <LogOut className='h-4 w-4' />
          ออกจากระบบ
        </button>
      </div>
    </aside>
  )
}
