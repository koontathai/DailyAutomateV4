import { NextResponse } from 'next/server'
import { db, jobSchedules } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { log } from '@/lib/logger'
import { removeSchedule, registerSchedule } from '@/lib/engine/scheduler'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; scheduleId: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { scheduleId } = await params
    const schedule = db.select().from(jobSchedules).where(eq(jobSchedules.id, scheduleId)).get()

    if (!schedule) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบ Schedule' } }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: schedule })
  } catch (error) {
    console.error('Error fetching schedule:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; scheduleId: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { scheduleId } = await params
    const existing = db.select().from(jobSchedules).where(eq(jobSchedules.id, scheduleId)).get()
    if (!existing) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบ Schedule' } }, { status: 404 })
    }

    const body = await request.json()
    const updateData: Record<string, unknown> = { updatedAt: new Date().toISOString() }

    if (body.type !== undefined) updateData.type = body.type
    if (body.expression !== undefined) updateData.expression = body.expression
    if (body.timezone !== undefined) updateData.timezone = body.timezone
    if (body.description !== undefined) updateData.description = body.description
    if (body.enabled !== undefined) updateData.enabled = body.enabled

    db.update(jobSchedules).set(updateData).where(eq(jobSchedules.id, scheduleId)).run()

    removeSchedule(scheduleId)
    const updated = db.select().from(jobSchedules).where(eq(jobSchedules.id, scheduleId)).get()
    if (updated && updated.enabled) {
      registerSchedule({
        id: updated.id,
        type: updated.type,
        expression: updated.expression,
        timezone: updated.timezone,
        enabled: updated.enabled,
        jobId: updated.jobId,
      })
    }

    await log('info', 'job', `แก้ไข Schedule`, {
      userId: (session.user as { id?: string })?.id,
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating schedule:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; scheduleId: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { scheduleId } = await params

    const existing = db.select().from(jobSchedules).where(eq(jobSchedules.id, scheduleId)).get()
    if (!existing) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบ Schedule' } }, { status: 404 })
    }

    removeSchedule(scheduleId)
    db.delete(jobSchedules).where(eq(jobSchedules.id, scheduleId)).run()

    await log('info', 'job', `ลบ Schedule`, {
      userId: (session.user as { id?: string })?.id,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting schedule:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}
