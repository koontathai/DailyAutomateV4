import { Bot, type Context } from 'grammy'
import { db, jobs, jobExecutions, systemSettings } from '@/lib/db'
import { eq, desc } from 'drizzle-orm'
import { log } from '@/lib/logger'

let telegramBot: Bot | null = null

function getAllowedChatIds(): string[] {
  try {
    const setting = db.select().from(systemSettings).where(eq(systemSettings.key, 'telegram_allowed_chat_ids')).get()
    if (!setting?.value) return []
    return JSON.parse(setting.value) as string[]
  } catch {
    return []
  }
}

export function startTelegramBot(token: string) {
  if (telegramBot) {
    telegramBot.stop()
  }

  telegramBot = new Bot(token)
  const allowedChatIds = getAllowedChatIds()

  telegramBot.use(async (ctx: Context, next) => {
    const chatId = ctx.chat?.id?.toString()
    if (!chatId || !allowedChatIds.includes(chatId)) {
      await ctx.reply('⛔ ไม่ได้รับอนุญาต Chat ID นี้ไม่อยู่ในรายการที่อนุญาต')
      return
    }
    await next()
  })

  telegramBot.command('help', async (ctx: Context) => {
    await ctx.reply(
      '🤖 *DailyAutomate Bot Commands*\n\n' +
      '/jobs — รายชื่องานทั้งหมด\n' +
      '/run \\<name\\> — สั่งรันงาน\n' +
      '/status — งานที่กำลังรันอยู่\n' +
      '/enable \\<name\\> — เปิดใช้งานงาน\n' +
      '/disable \\<name\\> — ปิดใช้งานงาน\n' +
      '/last \\<name\\> — ผลลัพธ์ล่าสุดของงาน',
      { parse_mode: 'MarkdownV2' }
    )
  })

  telegramBot.command('jobs', async (ctx: Context) => {
    try {
      const allJobs = db.select({
        id: jobs.id,
        name: jobs.name,
        isActive: jobs.isActive,
      }).from(jobs).all()

      if (allJobs.length === 0) {
        await ctx.reply('ยังไม่มีงาน')
        return
      }

      const lines = allJobs.map(j =>
        `${j.isActive ? '🟢' : '🔴'} *${j.name}* \\— ${j.isActive ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}`
      )
      await ctx.reply(lines.join('\n'), { parse_mode: 'MarkdownV2' })
    } catch {
      await ctx.reply('❌ เกิดข้อผิดพลาดในการดึงข้อมูลงาน')
    }
  })

  telegramBot.command('status', async (ctx: Context) => {
    try {
      const running = db.select().from(jobExecutions).where(eq(jobExecutions.status, 'running')).orderBy(desc(jobExecutions.startedAt)).limit(10).all()

      if (running.length === 0) {
        await ctx.reply('💤 ไม่มีงานที่กำลังรันอยู่')
        return
      }

      const jobNames: Record<string, string> = {}
      for (const e of running) {
        if (!jobNames[e.jobId]) {
          const job = db.select({ name: jobs.name }).from(jobs).where(eq(jobs.id, e.jobId)).get()
          jobNames[e.jobId] = job?.name || 'ไม่ทราบชื่อ'
        }
      }

      const lines = running.map(e => `🔄 *${jobNames[e.jobId]}* \\— เริ่ม ${e.startedAt}`)
      await ctx.reply(lines.join('\n'), { parse_mode: 'MarkdownV2' })
    } catch {
      await ctx.reply('❌ เกิดข้อผิดพลาด')
    }
  })

  telegramBot.command('run', async (ctx: Context) => {
    try {
      const jobName = (typeof ctx.match === 'string' ? ctx.match : String(ctx.match || '')).trim()
      if (!jobName) {
        await ctx.reply('❌ กรุณาระบุชื่องาน เช่น /run รายงานประจำวัน')
        return
      }

      const job = db.select().from(jobs).where(eq(jobs.name, jobName)).get()
      if (!job) {
        await ctx.reply(`❌ ไม่พบงาน "${jobName}"`)
        return
      }

      if (!job.isActive) {
        await ctx.reply(`⛔ งาน "${jobName}" ถูกปิดใช้งาน`)
        return
      }

      const { executeJob } = await import('@/lib/engine/executor')
      await executeJob(job.id, 'manual')
      await ctx.reply(`✅ เริ่มรัน "${jobName}" แล้ว`)
    } catch (error: any) {
      await ctx.reply(`❌ เกิดข้อผิดพลาด: ${error.message}`)
    }
  })

  telegramBot.command('enable', async (ctx: Context) => {
    try {
      const jobName = (typeof ctx.match === 'string' ? ctx.match : String(ctx.match || '')).trim()
      if (!jobName) {
        await ctx.reply('❌ กรุณาระบุชื่องาน เช่น /enable รายงานประจำวัน')
        return
      }

      const job = db.select().from(jobs).where(eq(jobs.name, jobName)).get()
      if (!job) {
        await ctx.reply(`❌ ไม่พบงาน "${jobName}"`)
        return
      }

      db.update(jobs).set({ isActive: true, updatedAt: new Date().toISOString() }).where(eq(jobs.id, job.id)).run()
      await ctx.reply(`✅ เปิดใช้งาน "${jobName}" แล้ว`)
    } catch (error: any) {
      await ctx.reply(`❌ เกิดข้อผิดพลาด: ${error.message}`)
    }
  })

  telegramBot.command('disable', async (ctx: Context) => {
    try {
      const jobName = (typeof ctx.match === 'string' ? ctx.match : String(ctx.match || '')).trim()
      if (!jobName) {
        await ctx.reply('❌ กรุณาระบุชื่องาน เช่น /disable รายงานประจำวัน')
        return
      }

      const job = db.select().from(jobs).where(eq(jobs.name, jobName)).get()
      if (!job) {
        await ctx.reply(`❌ ไม่พบงาน "${jobName}"`)
        return
      }

      db.update(jobs).set({ isActive: false, updatedAt: new Date().toISOString() }).where(eq(jobs.id, job.id)).run()
      await ctx.reply(`⛔ ปิดใช้งาน "${jobName}" แล้ว`)
    } catch (error: any) {
      await ctx.reply(`❌ เกิดข้อผิดพลาด: ${error.message}`)
    }
  })

  telegramBot.command('last', async (ctx: Context) => {
    try {
      const jobName = (typeof ctx.match === 'string' ? ctx.match : String(ctx.match || '')).trim()
      if (!jobName) {
        await ctx.reply('❌ กรุณาระบุชื่องาน เช่น /last รายงานประจำวัน')
        return
      }

      const job = db.select().from(jobs).where(eq(jobs.name, jobName)).get()
      if (!job) {
        await ctx.reply(`❌ ไม่พบงาน "${jobName}"`)
        return
      }

      const lastExec = db.select().from(jobExecutions).where(eq(jobExecutions.jobId, job.id)).orderBy(desc(jobExecutions.startedAt)).limit(1).get()
      if (!lastExec) {
        await ctx.reply(`💤 ยังไม่มีประวัติการทำงานของ "${jobName}"`)
        return
      }

      const statusEmoji = lastExec.status === 'success' ? '✅' : lastExec.status === 'failed' ? '❌' : '🔄'
      const statusText = lastExec.status === 'success' ? 'สำเร็จ' : lastExec.status === 'failed' ? 'ล้มเหลว' : 'กำลังทำงาน'
      let msg = `${statusEmoji} *${jobName}*\nสถานะ: ${statusText}\nเวลา: ${lastExec.startedAt}`
      if (lastExec.finishedAt) {
        msg += ` \\-\\> ${lastExec.finishedAt}`
      }
      if (lastExec.errorMessage) {
        msg += `\nข้อผิดพลาด: ${lastExec.errorMessage}`
      }
      await ctx.reply(msg, { parse_mode: 'MarkdownV2' })
    } catch (error: any) {
      await ctx.reply(`❌ เกิดข้อผิดพลาด: ${error.message}`)
    }
  })

  telegramBot.catch((err) => {
    console.error('Telegram Bot error:', err)
  })

  telegramBot.start()
  log('info', 'system', 'Telegram Bot เริ่มทำงาน (long polling)')

  return telegramBot
}

export function stopTelegramBot() {
  if (telegramBot) {
    telegramBot.stop()
    telegramBot = null
    log('info', 'system', 'Telegram Bot หยุดทำงาน')
  }
}

export function getTelegramBot(): Bot | null {
  return telegramBot
}

export async function sendTelegramMessage(chatId: string, message: string) {
  const token = db.select().from(systemSettings).where(eq(systemSettings.key, 'telegram_bot_token')).get()?.value
  if (!token) return

  try {
    const bot = telegramBot || new Bot(token)
    await bot.api.sendMessage(chatId, message, { parse_mode: 'Markdown' })
  } catch (error) {
    console.error('Failed to send Telegram message:', error)
  }
}