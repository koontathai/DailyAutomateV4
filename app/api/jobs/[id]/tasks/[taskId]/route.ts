import { NextResponse } from 'next/server'
import { db, tasks } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { log } from '@/lib/logger'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { taskId } = await params
    const task = db.select().from(tasks).where(eq(tasks.id, taskId)).get()

    if (!task) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบ Task' } }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: task })
  } catch (error) {
    console.error('Error fetching task:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { id: jobId, taskId } = await params
    const existing = db.select({ id: tasks.id }).from(tasks).where(eq(tasks.id, taskId)).get()
    if (!existing) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบ Task' } }, { status: 404 })
    }

    const body = await request.json()
    const updateData: Record<string, unknown> = { updatedAt: new Date().toISOString() }

    const fields = ['name', 'description', 'type', 'order', 'enabled', 'onFailure'] as const
    for (const field of fields) {
      if (body[field] !== undefined) {
        (updateData as Record<string, unknown>)[field] = body[field]
      }
    }

    if (body.config !== undefined) {
      updateData.config = typeof body.config === 'string' ? body.config : JSON.stringify(body.config)
    }

    db.update(tasks).set(updateData).where(eq(tasks.id, taskId)).run()

    await log('info', 'task', `แก้ไข Task`, {
      userId: (session.user as { id?: string })?.id,
      jobId,
      taskId,
    })

    const updated = db.select().from(tasks).where(eq(tasks.id, taskId)).get()
    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating task:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; taskId: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { id: jobId, taskId } = await params

    const existing = db.select({ id: tasks.id, name: tasks.name }).from(tasks).where(eq(tasks.id, taskId)).get()
    if (!existing) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบ Task' } }, { status: 404 })
    }

    db.delete(tasks).where(eq(tasks.id, taskId)).run()

    await log('info', 'task', `ลบ Task "${existing.name}"`, {
      userId: (session.user as { id?: string })?.id,
      jobId,
      taskId,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting task:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}