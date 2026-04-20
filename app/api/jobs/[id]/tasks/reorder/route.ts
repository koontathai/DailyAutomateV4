import { NextResponse } from 'next/server'
import { db, jobs, tasks } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { log } from '@/lib/logger'

export async function PUT(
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
    const { orders } = body as { orders: { id: string; order: number }[] }

    if (!Array.isArray(orders)) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุรายการลำดับ Task' } }, { status: 400 })
    }

    for (const item of orders) {
      if (!item.id || item.order === undefined) {
        continue
      }

      const existing = db.select({ id: tasks.id, jobId: tasks.jobId }).from(tasks).where(eq(tasks.id, item.id)).get()
      if (!existing || existing.jobId !== jobId) {
        continue
      }

      db.update(tasks).set({ order: item.order, updatedAt: new Date().toISOString() }).where(eq(tasks.id, item.id)).run()
    }

    await log('info', 'task', `จัดลำดับ Task ใหม่`, {
      userId: (session.user as { id?: string })?.id,
      jobId,
    })

    const reorderedTasks = db.select().from(tasks).where(eq(tasks.jobId, jobId)).orderBy(tasks.order).all()

    return NextResponse.json({ success: true, data: reorderedTasks })
  } catch (error) {
    console.error('Error reordering tasks:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}