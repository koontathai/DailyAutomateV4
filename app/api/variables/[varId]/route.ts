import { NextResponse } from 'next/server'
import { db, globalVariables } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { log } from '@/lib/logger'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ varId: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { varId } = await params
    const variable = db.select().from(globalVariables).where(eq(globalVariables.id, varId)).get()

    if (!variable) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบตัวแปร' } }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: variable })
  } catch (error) {
    console.error('Error fetching variable:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ varId: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { varId } = await params
    const existing = db.select({ id: globalVariables.id }).from(globalVariables).where(eq(globalVariables.id, varId)).get()
    if (!existing) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบตัวแปร' } }, { status: 404 })
    }

    const body = await request.json()
    const updateData: Record<string, unknown> = { updatedAt: new Date().toISOString() }

    if (body.value !== undefined) updateData.value = String(body.value)
    if (body.description !== undefined) updateData.description = body.description

    db.update(globalVariables).set(updateData).where(eq(globalVariables.id, varId)).run()

    await log('info', 'system', `แก้ไขตัวแปร`, { userId: (session.user as { id?: string })?.id })

    const updated = db.select().from(globalVariables).where(eq(globalVariables.id, varId)).get()
    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating variable:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ varId: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { varId } = await params

    const existing = db.select({ name: globalVariables.name }).from(globalVariables).where(eq(globalVariables.id, varId)).get()
    if (!existing) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบตัวแปร' } }, { status: 404 })
    }

    db.delete(globalVariables).where(eq(globalVariables.id, varId)).run()

    await log('info', 'system', `ลบตัวแปร "${existing.name}"`, { userId: (session.user as { id?: string })?.id })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting variable:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}