import { NextResponse } from 'next/server'
import { db, jobs, tasks } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { log } from '@/lib/logger'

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

    const jobTasks = db.select().from(tasks).where(eq(tasks.jobId, jobId)).orderBy(tasks.order).all()

    return NextResponse.json({ success: true, data: jobTasks })
  } catch (error) {
    console.error('Error fetching tasks:', error)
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
    const { name, type, config, description, order, enabled, onFailure } = body

    if (!name || !type) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุชื่อและประเภท Task' } }, { status: 400 })
    }

    if (!config) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุ Config ของ Task' } }, { status: 400 })
    }

    const existingTasks = db.select().from(tasks).where(eq(tasks.jobId, jobId)).all()
    const taskOrder = order ?? existingTasks.length

    const id = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join('')

    db.insert(tasks).values({
      id,
      jobId,
      name,
      description: description || null,
      type,
      config: typeof config === 'string' ? config : JSON.stringify(config),
      order: taskOrder,
      enabled: enabled ?? true,
      onFailure: onFailure || 'stop_job',
    }).run()

    await log('info', 'task', `สร้าง Task "${name}" ในงาน`, {
      userId: (session.user as { id?: string })?.id,
      jobId,
      taskId: id,
    })

    const newTask = db.select().from(tasks).where(eq(tasks.id, id)).get()

    return NextResponse.json({ success: true, data: newTask }, { status: 201 })
  } catch (error) {
    console.error('Error creating task:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}