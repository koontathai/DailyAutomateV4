import { Cron } from 'croner'
import { db, activityLogs, taskExecutionLogs, jobExecutions } from '@/lib/db'
import { lt } from 'drizzle-orm'
import fs from 'fs-extra'
import path from 'path'

const cleanupCron: Cron | null = null

export function startCleanupCron() {
  const cron = new Cron('0 3 * * *', { timezone: 'Asia/Bangkok' })

  cron.schedule(async () => {
    console.log('[Cleanup] Starting log cleanup...')
    const cutoffDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString()

    try {
      const taskLogsResult = db.delete(taskExecutionLogs)
        .where(lt(taskExecutionLogs.finishedAt, cutoffDate))
        .run()

      const activityLogsResult = db.delete(activityLogs)
        .where(lt(activityLogs.timestamp, cutoffDate))
        .run()

      console.log(`[Cleanup] Deleted ${taskLogsResult.changes} task logs, ${activityLogsResult.changes} activity logs older than 90 days`)
    } catch (error) {
      console.error('[Cleanup] Error during cleanup:', error)
    }
  })

  console.log('[Cleanup] Log cleanup cron registered (daily at 03:00)')
  return cron
}

export function startBackupCron() {
  const cron = new Cron('0 2 * * *', { timezone: 'Asia/Bangkok' })

  cron.schedule(async () => {
    console.log('[Backup] Starting database backup...')
    try {
      const dbPath = process.env.DATABASE_PATH || './data/dailyautomate.db'
      const backupDir = './backups'
      await fs.ensureDir(backupDir)

      const dateStr = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0]
      const backupPath = path.join(backupDir, `dailyautomate-${dateStr}.db`)

      await fs.copy(dbPath, backupPath)

      const files = await fs.readdir(backupDir)
      const dbFiles = files.filter(f => f.startsWith('dailyautomate-') && f.endsWith('.db'))
      dbFiles.sort()

      if (dbFiles.length > 30) {
        const filesToDelete = dbFiles.slice(0, dbFiles.length - 30)
        for (const file of filesToDelete) {
          await fs.remove(path.join(backupDir, file))
        }
        console.log(`[Backup] Deleted ${filesToDelete.length} old backups`)
      }

      console.log(`[Backup] Database backed up to ${backupPath}`)
    } catch (error) {
      console.error('[Backup] Error during backup:', error)
    }
  })

  console.log('[Backup] Database backup cron registered (daily at 02:00)')
  return cron
}
