import { db, jobs, tasks, jobExecutions, taskExecutionLogs, jobSchedules, globalVariables, systemSettings } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { generateId } from '@/lib/utils/helpers'
import { resolveVariables } from '@/lib/variables/resolver'
import { log } from '@/lib/logger'
import { executeFolderMgmt } from './tasks/folder-manager'
import { executeSqlToExcel } from './tasks/sql-to-excel'
import { executeSendEmail } from './tasks/send-email'
import { executeExcelMacro } from './tasks/excel-macro'
import { executeAccessMacro } from './tasks/access-macro'
import { decrypt } from '@/lib/utils/crypto'

export async function executeJob(jobId: string, triggerType: 'manual' | 'scheduled' = 'manual', triggeredBy?: string) {
  const executionId = generateId()
  const startedAt = new Date().toISOString()

  try {
    const job = db.select().from(jobs).where(eq(jobs.id, jobId)).get()
    if (!job) {
      throw new Error(`ไม่พบ Job: ${jobId}`)
    }

    if (!job.isActive) {
      throw new Error(`Job "${job.name}" ถูกปิดใช้งาน`)
    }

    db.insert(jobExecutions).values({
      id: executionId,
      jobId,
      status: 'running',
      triggerType,
      triggeredBy: triggeredBy || null,
      startedAt,
    }).run()

    await log('info', 'execution', `เริ่มรัน Job "${job.name}" (${triggerType})`, {
      userId: triggeredBy,
      jobId,
      executionId,
    })

    const jobTasks = db.select().from(tasks).where(eq(tasks.jobId, jobId)).orderBy(tasks.order).all()
    const enabledTasks = jobTasks.filter((t) => t.enabled)

    const globalVars = db.select().from(globalVariables).all()
    const customVars: Record<string, string> = {}
    for (const gv of globalVars) {
      customVars[gv.name] = gv.value
    }

    const variables: Record<string, string> = {
      ...customVars,
      JOB_ID: job.id,
      JOB_NAME: job.name,
      EXECUTION_ID: executionId,
    }

    let allSuccess = true

    for (const task of enabledTasks) {
      const taskLogId = generateId()
      const taskStartedAt = new Date().toISOString()

      db.insert(taskExecutionLogs).values({
        id: taskLogId,
        executionId,
        taskId: task.id,
        status: 'running',
        startedAt: taskStartedAt,
      }).run()

      await log('info', 'task', `เริ่ม Task "${task.name}"`, {
        jobId,
        taskId: task.id,
        executionId,
        meta: { taskLogId },
      })

      try {
        const taskConfig = typeof task.config === 'string' ? JSON.parse(task.config) : task.config
        let output = ''

        switch (task.type) {
          case 'folder_mgmt':
            output = await executeFolderMgmt(taskConfig, variables)
            break
          case 'sql_to_excel':
            output = await executeSqlToExcel(taskConfig, variables)
            break
          case 'send_email':
            output = await executeSendEmail(taskConfig, variables)
            break
          case 'excel_macro':
            output = await executeExcelMacro(taskConfig, variables)
            break
          case 'access_macro':
            output = await executeAccessMacro(taskConfig, variables)
            break
          default:
            throw new Error(`ประเภท Task ไม่รู้จัก: ${task.type}`)
        }

        const finishedAt = new Date().toISOString()
        db.update(taskExecutionLogs).set({
          status: 'success',
          finishedAt,
          output,
        }).where(eq(taskExecutionLogs.id, taskLogId)).run()

        await log('info', 'task', `Task "${task.name}" สำเร็จ: ${output}`, {
          jobId,
          taskId: task.id,
          executionId,
          meta: { taskLogId },
        })
      } catch (error: any) {
        const finishedAt = new Date().toISOString()
        db.update(taskExecutionLogs).set({
          status: 'failed',
          finishedAt,
          errorMessage: error.message,
        }).where(eq(taskExecutionLogs.id, taskLogId)).run()

        await log('error', 'task', `Task "${task.name}" ล้มเหลว: ${error.message}`, {
          jobId,
          taskId: task.id,
          executionId,
          meta: { taskLogId },
        })

        if (task.onFailure === 'stop_job') {
          allSuccess = false
          const finishedAt = new Date().toISOString()
          db.update(jobExecutions).set({
            status: 'failed',
            finishedAt,
            errorMessage: `Task "${task.name}" ล้มเหลว: ${error.message}`,
          }).where(eq(jobExecutions.id, executionId)).run()

          await sendNotification(job, executionId, false, error.message)
          return
        }
      }
    }

    const finishedAt = new Date().toISOString()
    db.update(jobExecutions).set({
      status: allSuccess ? 'success' : 'failed',
      finishedAt,
    }).where(eq(jobExecutions.id, executionId)).run()

    await log('info', 'execution', `Job "${job.name}" เสร็จสิ้น (${allSuccess ? 'สำเร็จ' : 'มีข้อผิดพลาด'})`, {
      jobId,
      executionId,
    })

    await sendNotification(job, executionId, allSuccess)
  } catch (error: any) {
    const finishedAt = new Date().toISOString()
    db.update(jobExecutions).set({
      status: 'failed',
      finishedAt,
      errorMessage: error.message,
    }).where(eq(jobExecutions.id, executionId)).run()

    await log('error', 'execution', `Job ล้มเหลว: ${error.message}`, {
      jobId,
      executionId,
    })
  }
}

export async function executeSingleTask(taskId: string, triggerType: 'manual' | 'scheduled' = 'manual', triggeredBy?: string) {
  const executionId = generateId()
  const startedAt = new Date().toISOString()

  try {
    const task = db.select().from(tasks).where(eq(tasks.id, taskId)).get()
    if (!task) {
      throw new Error(`ไม่พบ Task: ${taskId}`)
    }

    const job = db.select().from(jobs).where(eq(jobs.id, task.jobId)).get()
    if (!job) {
      throw new Error(`ไม่พบ Job: ${task.jobId}`)
    }

    if (!task.enabled) {
      throw new Error(`Task "${task.name}" ถูกปิดใช้งาน`)
    }

    db.insert(jobExecutions).values({
      id: executionId,
      jobId: task.jobId,
      status: 'running',
      triggerType,
      triggeredBy: triggeredBy || null,
      startedAt,
    }).run()

    const taskLogId = generateId()
    db.insert(taskExecutionLogs).values({
      id: taskLogId,
      executionId,
      taskId: task.id,
      status: 'running',
      startedAt,
    }).run()

    await log('info', 'task', `เริ่มรัน Task "${task.name}" (${triggerType})`, {
      userId: triggeredBy,
      jobId: task.jobId,
      taskId: task.id,
      executionId,
      meta: { taskLogId },
    })

    const globalVars = db.select().from(globalVariables).all()
    const customVars: Record<string, string> = {}
    for (const gv of globalVars) {
      customVars[gv.name] = gv.value
    }

    const variables: Record<string, string> = {
      ...customVars,
      JOB_ID: job.id,
      JOB_NAME: job.name,
      EXECUTION_ID: executionId,
    }

    const taskConfig = typeof task.config === 'string' ? JSON.parse(task.config) : task.config
    let output = ''

    switch (task.type) {
      case 'folder_mgmt':
        output = await executeFolderMgmt(taskConfig, variables)
        break
      case 'sql_to_excel':
        output = await executeSqlToExcel(taskConfig, variables)
        break
      case 'send_email':
        output = await executeSendEmail(taskConfig, variables)
        break
      case 'excel_macro':
        output = await executeExcelMacro(taskConfig, variables)
        break
      case 'access_macro':
        output = await executeAccessMacro(taskConfig, variables)
        break
      default:
        throw new Error(`ประเภท Task ไม่รู้จัก: ${task.type}`)
    }

    const finishedAt = new Date().toISOString()
    db.update(taskExecutionLogs).set({
      status: 'success',
      finishedAt,
      output,
    }).where(eq(taskExecutionLogs.id, taskLogId)).run()

    db.update(jobExecutions).set({
      status: 'success',
      finishedAt,
    }).where(eq(jobExecutions.id, executionId)).run()

    await log('info', 'task', `Task "${task.name}" สำเร็จ: ${output}`, {
      jobId: task.jobId,
      taskId: task.id,
      executionId,
      meta: { taskLogId },
    })

    return { success: true, output, executionId }
  } catch (error: any) {
    const finishedAt = new Date().toISOString()
    db.update(jobExecutions).set({
      status: 'failed',
      finishedAt,
      errorMessage: error.message,
    }).where(eq(jobExecutions.id, executionId)).run()

    await log('error', 'task', `Task ล้มเหลว: ${error.message}`, {
      jobId: (db.select({ jobId: tasks.jobId }).from(tasks).where(eq(tasks.id, taskId)).get())?.jobId,
      taskId,
      executionId,
    })

    return { success: false, error: error.message, executionId }
  }
}

async function sendNotification(
  job: typeof jobs.$inferSelect,
  executionId: string,
  success: boolean,
  errorMessage?: string
) {
  const shouldNotifyEmail = job.notifyEmail && (
    (success && job.notifyOnSuccess) || (!success && job.notifyOnFailure)
  )

  const shouldNotifyTelegram = job.notifyTelegram && (
    (success && job.notifyOnSuccess) || (!success && job.notifyOnFailure)
  )

  if (!shouldNotifyEmail && !shouldNotifyTelegram) return

  const jobName = job.name
  const status = success ? 'สำเร็จ' : 'ล้มเหลว'
  const time = new Date().toLocaleString('th-TH')

  const message = `Job: ${jobName}\nสถานะ: ${status}\nเวลา: ${time}${errorMessage ? `\nข้อผิดพลาด: ${errorMessage}` : ''}`

  if (shouldNotifyEmail && job.notifyEmailRecipients) {
    try {
      const settings = db.select().from(systemSettings).all()
      const smtpHost = settings.find((s) => s.key === 'smtp_host')?.value
      const smtpPort = settings.find((s) => s.key === 'smtp_port')?.value
      const smtpUser = settings.find((s) => s.key === 'smtp_user')?.value
      const smtpPassEncrypted = settings.find((s) => s.key === 'smtp_pass')?.value
      const smtpPass = smtpPassEncrypted ? decrypt(smtpPassEncrypted) : ''

      if (smtpHost && smtpPort && smtpUser && smtpPass) {
        const nodemailer = await import('nodemailer')
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: parseInt(smtpPort),
          secure: smtpPort === '465',
          auth: { user: smtpUser, pass: smtpPass },
        })

        const recipients = job.notifyEmailRecipients.split(',').map((e) => e.trim())
        await transporter.sendMail({
          from: smtpUser,
          to: recipients.join(', '),
          subject: `[DailyAutomate] Job "${jobName}" ${status}`,
          text: message,
        })

        await log('info', 'notification', `ส่งอีเมลแจ้งเตือนสำเร็จ (${recipients.length} ผู้รับ)`, {
          jobId: job.id,
          executionId,
        })
      }
    } catch (error: any) {
      await log('error', 'notification', `ส่งอีเมลแจ้งเตือนล้มเหลว: ${error.message}`, {
        jobId: job.id,
        executionId,
      })
    }
  }

  if (shouldNotifyTelegram && job.telegramChatId) {
    try {
      const tokenSetting = db.select().from(systemSettings).where(eq(systemSettings.key, 'telegram_bot_token')).get()
      if (tokenSetting) {
        const token = decrypt(tokenSetting.value)
        const { Bot } = await import('grammy')
        const bot = new Bot(token)
        await bot.api.sendMessage(job.telegramChatId, message)

        await log('info', 'notification', `ส่ง Telegram แจ้งเตือนสำเร็จ`, {
          jobId: job.id,
          executionId,
        })
      }
    } catch (error: any) {
      await log('error', 'notification', `ส่ง Telegram แจ้งเตือนล้มเหลว: ${error.message}`, {
        jobId: job.id,
        executionId,
      })
    }
  }
}
