import { Cron } from 'croner'
import cronstrue from 'cronstrue'
import { db, jobSchedules } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { executeJob } from './executor'

const schedulePool = new Map<string, Cron>()

export function getScheduleDescription(expression: string): string {
  try {
    return cronstrue.toString(expression, { locale: 'th' })
  } catch {
    return expression
  }
}

export function getNextRuns(expression: string, timezone: string | null, count: number = 5): string[] {
  try {
    const cron = new Cron(expression, { timezone: timezone || undefined })
    return cron.nextRuns(count).map((d) => d.toISOString())
  } catch {
    return []
  }
}

export function registerSchedule(schedule: { id: string; type: string; expression: string; timezone: string | null; enabled: boolean; jobId: string }) {
  if (!schedule.enabled) return

  if (schedulePool.has(schedule.id)) {
    pauseSchedule(schedule.id)
  }

  let cronExpression = schedule.expression

  if (schedule.type === 'interval') {
    cronExpression = convertIntervalToCron(schedule.expression)
  }

  if (schedule.type === 'date') {
    const runDate = new Date(schedule.expression)
    const cron = new Cron(schedule.expression, {
      timezone: schedule.timezone || undefined,
    })
    schedulePool.set(schedule.id, cron)
    return
  }

  try {
    const cron = new Cron(cronExpression, {
      timezone: schedule.timezone || undefined,
    })

    cron.schedule(async () => {
      console.log(`[Scheduler] Triggering job ${schedule.jobId} from schedule ${schedule.id}`)
      await executeJob(schedule.jobId, 'scheduled')
    })

    schedulePool.set(schedule.id, cron)
    console.log(`[Scheduler] Registered schedule ${schedule.id} (${schedule.type}: ${schedule.expression})`)
  } catch (error) {
    console.error(`[Scheduler] Failed to register schedule ${schedule.id}:`, error)
  }
}

export function pauseSchedule(scheduleId: string) {
  const cron = schedulePool.get(scheduleId)
  if (cron) {
    cron.pause()
    console.log(`[Scheduler] Paused schedule ${scheduleId}`)
  }
}

export function resumeSchedule(scheduleId: string, schedule?: { id: string; type: string; expression: string; timezone: string | null; enabled: boolean; jobId: string }) {
  const cron = schedulePool.get(scheduleId)
  if (cron && schedule) {
    cron.resume()
    console.log(`[Scheduler] Resumed schedule ${scheduleId}`)
  } else if (schedule) {
    registerSchedule(schedule)
  }
}

export function removeSchedule(scheduleId: string) {
  const cron = schedulePool.get(scheduleId)
  if (cron) {
    cron.stop()
    schedulePool.delete(scheduleId)
    console.log(`[Scheduler] Removed schedule ${scheduleId}`)
  }
}

export async function initAllSchedules() {
  console.log('[Scheduler] Initializing all schedules...')
  
  const schedules = db.select().from(jobSchedules).where(eq(jobSchedules.enabled, true)).all()
  
  for (const schedule of schedules) {
    registerSchedule({
      id: schedule.id,
      type: schedule.type,
      expression: schedule.expression,
      timezone: schedule.timezone,
      enabled: schedule.enabled,
      jobId: schedule.jobId,
    })
  }
  
  console.log(`[Scheduler] Initialized ${schedules.length} schedules`)
}

function convertIntervalToCron(interval: string): string {
  const match = interval.match(/^(\d+)(s|m|h|d)$/)
  if (!match) return interval

  const value = parseInt(match[1])
  const unit = match[2]

  switch (unit) {
    case 's':
      if (value >= 60) return `*/${Math.floor(value / 60)} * * * *`
      return `*/${value} * * * *`
    case 'm':
      if (value >= 60) {
        const hours = Math.floor(value / 60)
        return `0 */${hours} * * *`
      }
      return `*/${value} * * * *`
    case 'h':
      return `0 */${value} * * *`
    case 'd':
      return `0 0 */${value} * *`
    default:
      return interval
  }
}
