'use client'

import { useSession } from 'next-auth/react'
import { ThemeToggle } from './theme-toggle'
import { User } from 'lucide-react'

export function Topbar() {
  const { data: session } = useSession()
  const user = session?.user as { displayName?: string; role?: string } | undefined

  return (
    <header className='sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-background px-6'>
      <div />
      <div className='flex items-center gap-3'>
        <ThemeToggle />
        <div className='flex items-center gap-2 text-sm text-muted-foreground'>
          <User className='h-4 w-4' />
          <span>{user?.displayName ?? user?.role ?? ''}</span>
          {user?.role === 'admin' && (
            <span className='ml-1 rounded bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary'>
              Admin
            </span>
          )}
        </div>
      </div>
    </header>
  )
}