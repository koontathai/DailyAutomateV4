import { NextResponse } from 'next/server'
import { db, jobExecutions, jobs } from '@/lib/db'
import { eq, desc } from 'drizzle-orm'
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

    const { id: jobId } = await params
    const job = db.select({ id: jobs.id }).from(jobs).where(eq(jobs.id, jobId)).get()
    if (!job) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบงาน' } }, { status: 404 })
    }

    const executions = db.select().from(jobExecutions)
      .where(eq(jobExecutions.jobId, jobId))
      .orderBy(desc(jobExecutions.startedAt))
      .limit(50)
      .all()

    return NextResponse.json({ success: true, data: executions })
  } catch (error) {
    console.error('Error fetching executions:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}
