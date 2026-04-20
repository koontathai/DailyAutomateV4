import { NextResponse } from 'next/server'
import { db, jobs, jobSchedules, tasks } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { log } from '@/lib/logger'

export async function GET(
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

    const schedules = db.select().from(jobSchedules).where(eq(jobSchedules.jobId, id)).all()
    const jobTasks = db.select().from(tasks).where(eq(tasks.jobId, id)).orderBy(tasks.order).all()

    return NextResponse.json({
      success: true,
      data: { ...job, schedules, tasks: jobTasks },
    })
  } catch (error) {
    console.error('Error fetching job:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    const existing = db.select({ id: jobs.id }).from(jobs).where(eq(jobs.id, id)).get()
    if (!existing) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบงาน' } }, { status: 404 })
    }

    const updateData: Record<string, unknown> = { updatedAt: new Date().toISOString() }

    const fields = ['name', 'description', 'isActive', 'notifyEmail', 'notifyOnSuccess', 'notifyOnFailure', 'notifyTelegram', 'telegramChatId', 'notifyEmailRecipients'] as const
    for (const field of fields) {
      if (body[field] !== undefined) {
        (updateData as Record<string, unknown>)[field] = body[field]
      }
    }

    if (body.notifyEmailConfig !== undefined) {
      updateData.notifyEmailConfig = body.notifyEmailConfig ? JSON.stringify(body.notifyEmailConfig) : null
    }

    db.update(jobs).set(updateData).where(eq(jobs.id, id)).run()

    await log('info', 'job', `แก้ไขงาน "${body.name || id}"`, { userId: (session.user as { id?: string })?.id, jobId: id })

    const updated = db.select().from(jobs).where(eq(jobs.id, id)).get()
    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating job:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { id } = await params

    const existing = db.select({ id: jobs.id, name: jobs.name }).from(jobs).where(eq(jobs.id, id)).get()
    if (!existing) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบงาน' } }, { status: 404 })
    }

    db.delete(jobs).where(eq(jobs.id, id)).run()

    await log('info', 'job', `ลบงาน "${existing.name}"`, { userId: (session.user as { id?: string })?.id, jobId: id })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting job:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}