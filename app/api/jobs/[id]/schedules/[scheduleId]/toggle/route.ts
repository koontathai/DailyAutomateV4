import { NextResponse } from 'next/server'
import { db, jobSchedules } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { pauseSchedule, resumeSchedule, removeSchedule, registerSchedule } from '@/lib/engine/scheduler'

export async function PATCH(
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

    const newEnabled = !schedule.enabled

    db.update(jobSchedules).set({ enabled: newEnabled, updatedAt: new Date().toISOString() }).where(eq(jobSchedules.id, scheduleId)).run()

    if (newEnabled) {
      resumeSchedule(scheduleId, {
        id: schedule.id,
        type: schedule.type,
        expression: schedule.expression,
        timezone: schedule.timezone,
        enabled: newEnabled,
        jobId: schedule.jobId,
      })
    } else {
      pauseSchedule(scheduleId)
    }

    return NextResponse.json({ success: true, data: { ...schedule, enabled: newEnabled } })
  } catch (error) {
    console.error('Error toggling schedule:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}
