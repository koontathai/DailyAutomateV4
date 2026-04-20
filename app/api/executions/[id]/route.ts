import { NextResponse } from 'next/server'
import { db, jobExecutions, taskExecutionLogs } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'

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
    const execution = db.select().from(jobExecutions).where(eq(jobExecutions.id, id)).get()

    if (!execution) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบการทำงาน' } }, { status: 404 })
    }

    const taskLogs = db.select().from(taskExecutionLogs).where(eq(taskExecutionLogs.executionId, id)).all()

    return NextResponse.json({ success: true, data: { ...execution, taskLogs } })
  } catch (error) {
    console.error('Error fetching execution:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}