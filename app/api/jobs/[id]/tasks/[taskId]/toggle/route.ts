import { NextResponse } from 'next/server'
import { db, tasks } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { log } from '@/lib/logger'

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { id: jobId, taskId } = await params
    const task = db.select().from(tasks).where(eq(tasks.id, taskId)).get()

    if (!task) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบ Task' } }, { status: 404 })
    }

    const newEnabled = !task.enabled

    db.update(tasks).set({ enabled: newEnabled, updatedAt: new Date().toISOString() }).where(eq(tasks.id, taskId)).run()

    await log('info', 'task', `${newEnabled ? 'เปิดใช้งาน' : 'ปิดใช้งาน'} Task "${task.name}"`, {
      userId: (session.user as { id?: string })?.id,
      jobId,
      taskId,
    })

    return NextResponse.json({ success: true, data: { ...task, enabled: newEnabled } })
  } catch (error) {
    console.error('Error toggling task:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}