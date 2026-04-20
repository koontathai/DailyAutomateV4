import { NextResponse } from 'next/server'
import { db, jobSchedules } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { Cron } from 'croner'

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

    try {
      const cron = new Cron(schedule.expression, { timezone: schedule.timezone || undefined })
      const nextRuns = cron.nextRuns(5)
      return NextResponse.json({
        success: true,
        data: nextRuns.map((d: Date) => d.toISOString()),
      })
    } catch {
      return NextResponse.json({ success: true, data: [] })
    }
  } catch (error) {
    console.error('Error getting next runs:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}