import { NextResponse } from 'next/server'
import { db, jobSchedules, jobs } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { log } from '@/lib/logger'
import { registerSchedule } from '@/lib/engine/scheduler'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { id: jobId } = await params
    const job = db.select({ id: jobs.id }).from(jobs).where(eq(jobs.id, jobId)).get()
    if (!job) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบงาน' } }, { status: 404 })
    }

    const schedules = db.select().from(jobSchedules).where(eq(jobSchedules.jobId, jobId)).all()

    return NextResponse.json({ success: true, data: schedules })
  } catch (error) {
    console.error('Error fetching schedules:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { id: jobId } = await params
    const job = db.select({ id: jobs.id }).from(jobs).where(eq(jobs.id, jobId)).get()
    if (!job) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบงาน' } }, { status: 404 })
    }

    const body = await request.json()
    const { type, expression, timezone, description, enabled } = body

    if (!type || !expression) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุประเภทและ expression' } }, { status: 400 })
    }

    if (!['cron', 'date', 'interval'].includes(type)) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'ประเภทต้องเป็น cron, date หรือ interval' } }, { status: 400 })
    }

    const id = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join('')

    db.insert(jobSchedules).values({
      id,
      jobId,
      type,
      expression,
      timezone: timezone || null,
      description: description || null,
      enabled: enabled ?? true,
    }).run()

    await log('info', 'job', `เพิ่ม Schedule ใหม่ให้งาน`, {
      userId: (session.user as { id?: string })?.id,
      jobId,
    })

    const newSchedule = db.select().from(jobSchedules).where(eq(jobSchedules.id, id)).get()

    if (newSchedule && newSchedule.enabled) {
      registerSchedule({
        id: newSchedule.id,
        type: newSchedule.type,
        expression: newSchedule.expression,
        timezone: newSchedule.timezone,
        enabled: newSchedule.enabled,
        jobId: newSchedule.jobId,
      })
    }

    return NextResponse.json({ success: true, data: newSchedule }, { status: 201 })
  } catch (error) {
    console.error('Error creating schedule:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}