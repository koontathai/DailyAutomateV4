import { NextResponse } from 'next/server'
import { db, jobs, tasks } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { executeSingleTask } from '@/lib/engine/executor'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { id: jobId, taskId } = await params

    const job = db.select().from(jobs).where(eq(jobs.id, jobId)).get()
    if (!job) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบงาน' } }, { status: 404 })
    }

    const task = db.select().from(tasks).where(eq(tasks.id, taskId)).get()
    if (!task) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบ Task' } }, { status: 404 })
    }

    if (!task.enabled) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Task นี้ถูกปิดใช้งาน' } }, { status: 400 })
    }

    const userId = (session.user as { id?: string })?.id
    const result = await executeSingleTask(taskId, 'manual', userId)

    if (result.success) {
      return NextResponse.json({ success: true, data: { executionId: result.executionId, output: result.output } })
    } else {
      return NextResponse.json({ success: false, error: { code: 'EXECUTION_ERROR', message: result.error } }, { status: 500 })
    }
  } catch (error: any) {
    console.error('Error running task:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: error.message || 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}
