import { NextResponse } from 'next/server'
import { db, jobs, tasks } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { log } from '@/lib/logger'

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

    const job = db.select({ id: jobs.id }).from(jobs).where(eq(jobs.id, jobId)).get()
    if (!job) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบงาน' } }, { status: 404 })
    }

    const task = db.select().from(tasks).where(eq(tasks.id, taskId)).get()
    if (!task) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบ Task' } }, { status: 404 })
    }

    const existingTasks = db.select().from(tasks).where(eq(tasks.jobId, jobId)).all()
    const newOrder = existingTasks.length

    const newId = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join('')
    const newName = `${task.name} (สำเนา)`

    db.insert(tasks).values({
      id: newId,
      jobId,
      name: newName,
      description: task.description,
      type: task.type,
      config: task.config,
      order: newOrder,
      enabled: task.enabled,
      onFailure: task.onFailure,
    }).run()

    await log('info', 'task', `คัดลอก Task "${task.name}" เป็น "${newName}"`, {
      userId: (session.user as { id?: string })?.id,
      jobId,
      taskId: newId,
    })

    const newTask = db.select().from(tasks).where(eq(tasks.id, newId)).get()

    return NextResponse.json({ success: true, data: newTask }, { status: 201 })
  } catch (error) {
    console.error('Error duplicating task:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}