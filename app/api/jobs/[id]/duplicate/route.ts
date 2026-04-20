import { NextResponse } from 'next/server'
import { db, jobs, jobSchedules, tasks } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { log } from '@/lib/logger'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { id } = await params
    const job = db.select().from(jobs).where(eq(jobs.id, id)).get()

    if (!job) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบงาน' } }, { status: 404 })
    }

    const newId = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join('')
    const newName = `${job.name} (สำเนา)`

    db.insert(jobs).values({
      id: newId,
      name: newName,
      description: job.description,
      isActive: false,
      notifyEmail: job.notifyEmail,
      notifyEmailConfig: job.notifyEmailConfig,
      notifyEmailRecipients: job.notifyEmailRecipients,
      notifyOnSuccess: job.notifyOnSuccess,
      notifyOnFailure: job.notifyOnFailure,
      notifyTelegram: job.notifyTelegram,
      telegramChatId: job.telegramChatId,
      createdBy: (session.user as { id?: string })?.id || null,
    }).run()

    const schedules = db.select().from(jobSchedules).where(eq(jobSchedules.jobId, id)).all()
    for (const schedule of schedules) {
      const scheduleId = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join('')
      db.insert(jobSchedules).values({
        id: scheduleId,
        jobId: newId,
        type: schedule.type,
        expression: schedule.expression,
        timezone: schedule.timezone,
        description: schedule.description,
        enabled: schedule.enabled,
      }).run()
    }

    const jobTasks = db.select().from(tasks).where(eq(tasks.jobId, id)).orderBy(tasks.order).all()
    for (const task of jobTasks) {
      const taskId = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join('')
      db.insert(tasks).values({
        id: taskId,
        jobId: newId,
        name: task.name,
        description: task.description,
        type: task.type,
        config: task.config,
        order: task.order,
        enabled: task.enabled,
        onFailure: task.onFailure,
      }).run()
    }

    await log('info', 'job', `คัดลอกงาน "${job.name}" เป็น "${newName}"`, {
      userId: (session.user as { id?: string })?.id,
      jobId: newId,
    })

    return NextResponse.json({ success: true, data: { id: newId, name: newName } }, { status: 201 })
  } catch (error) {
    console.error('Error duplicating job:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}