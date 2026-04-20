import { initAllSchedules } from './lib/engine/scheduler'
import { startBackupCron, startCleanupCron } from './lib/engine/cron-jobs'
import { db, systemSettings } from './lib/db'
import { eq } from 'drizzle-orm'
import { startTelegramBot } from './lib/telegram-bot'
import { decrypt } from './lib/utils/crypto'

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    console.log('[Server] Starting DailyAutomate V4...')

    try {
      await initAllSchedules()
      console.log(`[Server] Schedules initialized`)

      startBackupCron()
      startCleanupCron()

      const telegramToken = db.select().from(systemSettings).where(eq(systemSettings.key, 'telegram_bot_token')).get()
      if (telegramToken) {
        try {
          const token = decrypt(telegramToken.value)
          await startTelegramBot(token)
          console.log('[Server] Telegram Bot started')
        } catch (error) {
          console.error('[Server] Failed to start Telegram Bot:', error)
        }
      }

      console.log('[Server] DailyAutomate V4 started successfully')
    } catch (error) {
      console.error('[Server] Error during startup:', error)
    }
  }
}
