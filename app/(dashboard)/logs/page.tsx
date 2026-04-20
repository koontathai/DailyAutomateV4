'use client'

import { useState, useEffect, useCallback } from 'react'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Input } from '@/components/ui/input'

interface LogEntry {
  id: string
  timestamp: string
  level: string
  category: string
  message: string
  userId?: string | null
  jobId?: string | null
  taskId?: string | null
  executionId?: string | null
  meta?: Record<string, unknown> | null
}

const levelColors: Record<string, string> = {
  debug: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
  info: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
  warn: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
  error: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
}

const levelLabels: Record<string, string> = {
  debug: 'DEBUG',
  info: 'INFO',
  warn: 'WARN',
  error: 'ERROR',
}

export default function LogsPage() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [filterLevel, setFilterLevel] = useState<string>('all')
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLive, setIsLive] = useState(true)
  const [initialized, setInitialized] = useState(false)

  const fetchLogs = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (filterLevel !== 'all') params.set('level', filterLevel)
      if (filterCategory !== 'all') params.set('category', filterCategory)

      const res = await fetch(`/api/logs?${params.toString()}`)
      const data = await res.json()
      if (data.success) {
        setLogs(data.data)
      }
    } catch {
      // ignore fetch errors
    } finally {
      setInitialized(true)
    }
  }, [filterLevel, filterCategory])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  useEffect(() => {
    if (!isLive) return

    const eventSource = new EventSource('/api/logs/stream')

    eventSource.onmessage = (event) => {
      try {
        const entry: LogEntry = JSON.parse(event.data)
        setLogs((prev) => [entry, ...prev].slice(0, 500))
      } catch {
        // ignore parse errors
      }
    }

    eventSource.onerror = () => {
      eventSource.close()
    }

    return () => {
      eventSource.close()
    }
  }, [isLive])

  const filteredLogs = logs.filter((log) => {
    if (filterLevel !== 'all' && log.level !== filterLevel) return false
    if (filterCategory !== 'all' && log.category !== filterCategory) return false
    if (searchQuery && !log.message.toLowerCase().includes(searchQuery.toLowerCase())) return false
    return true
  })

  return (
    <div className='p-6 space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-3xl font-bold'>Activity Logs</h1>
          <p className='text-muted-foreground'>บันทึกการทำงานทั้งหมดในระบบ</p>
        </div>
        <div className='flex items-center gap-2'>
          <button
            onClick={() => setIsLive(!isLive)}
            className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors ${
              isLive
                ? 'border-green-500 bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-400'
                : 'border-border hover:bg-accent'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${isLive ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
            {isLive ? 'Live' : 'Paused'}
          </button>
        </div>
      </div>

      <div className='flex gap-4'>
        <Input
          placeholder='ค้นหาข้อความ...'
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className='max-w-xs'
        />
        <Select value={filterLevel} onValueChange={setFilterLevel}>
          <SelectTrigger className='w-[140px]'>
            <SelectValue placeholder='ระดับ' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>ทั้งหมด</SelectItem>
            <SelectItem value='debug'>DEBUG</SelectItem>
            <SelectItem value='info'>INFO</SelectItem>
            <SelectItem value='warn'>WARN</SelectItem>
            <SelectItem value='error'>ERROR</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className='w-[160px]'>
            <SelectValue placeholder='หมวดหมู่' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>ทั้งหมด</SelectItem>
            <SelectItem value='job'>งาน</SelectItem>
            <SelectItem value='task'>Task</SelectItem>
            <SelectItem value='execution'>การทำงาน</SelectItem>
            <SelectItem value='auth'>การเข้าสู่ระบบ</SelectItem>
            <SelectItem value='system'>ระบบ</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className='rounded-xl border bg-card'>
        <ScrollArea className='h-[600px]'>
          <div className='p-4 space-y-1 font-mono text-sm'>
            {!initialized ? (
              <p className='text-muted-foreground text-center py-8'>กำลังโหลด...</p>
            ) : filteredLogs.length === 0 ? (
              <p className='text-muted-foreground text-center py-8'>ยังไม่มี Log</p>
            ) : (
              filteredLogs.map((log) => (
                <div key={log.id} className='flex items-start gap-3 py-1.5 hover:bg-accent/50 rounded px-2'>
                  <span className='text-muted-foreground text-xs whitespace-nowrap min-w-[80px]'>
                    {new Date(log.timestamp).toLocaleTimeString('th-TH')}
                  </span>
                  <Badge
                    variant='outline'
                    className={`text-xs font-mono ${levelColors[log.level] || ''}`}
                  >
                    {levelLabels[log.level] || log.level}
                  </Badge>
                  <Badge variant='outline' className='text-xs'>
                    {log.category}
                  </Badge>
                  <span className='flex-1'>{log.message}</span>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}