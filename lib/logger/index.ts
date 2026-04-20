import { EventEmitter } from 'events'
import { db } from '@/lib/db'
import { activityLogs } from '@/lib/db/schema'

export const logEmitter = new EventEmitter()
logEmitter.setMaxListeners(50)

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LogEntry {
  id: string
  timestamp: string
  level: LogLevel
  category: string
  message: string
  userId?: string | null
  jobId?: string | null
  taskId?: string | null
  executionId?: string | null
  meta?: Record<string, unknown>
}

function generateId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function log(
  level: LogLevel,
  category: string,
  message: string,
  options?: {
    userId?: string
    jobId?: string
    taskId?: string
    executionId?: string
    meta?: Record<string, unknown>
  }
): Promise<LogEntry> {
  const entry: LogEntry = {
    id: generateId(),
    timestamp: new Date().toISOString(),
    level,
    category,
    message,
    userId: options?.userId ?? null,
    jobId: options?.jobId ?? null,
    taskId: options?.taskId ?? null,
    executionId: options?.executionId ?? null,
    meta: options?.meta,
  }

  try {
    db.insert(activityLogs).values({
      id: entry.id,
      timestamp: entry.timestamp,
      level: entry.level,
      category: entry.category,
      message: entry.message,
      userId: entry.userId,
      jobId: entry.jobId,
      taskId: entry.taskId,
      executionId: entry.executionId,
      meta: entry.meta ? JSON.stringify(entry.meta) : null,
    }).run()
  } catch (error) {
    console.error('Failed to write log to database:', error)
  }

  logEmitter.emit('log', entry)

  return entry
}

export function createLogStream() {
  return {
    onLog: (handler: (entry: LogEntry) => void) => {
      logEmitter.on('log', handler)
      return () => logEmitter.off('log', handler)
    },
  }
}
