import { NextResponse } from 'next/server'
import { db, globalVariables } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { log } from '@/lib/logger'

export async function GET() {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const variables = db.select().from(globalVariables).all()
    return NextResponse.json({ success: true, data: variables })
  } catch (error) {
    console.error('Error fetching variables:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const body = await request.json()
    const { name, value, description } = body

    if (!name || value === undefined) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุชื่อและค่า' } }, { status: 400 })
    }

    const existing = db.select({ id: globalVariables.id }).from(globalVariables).where(eq(globalVariables.name, name)).get()
    if (existing) {
      return NextResponse.json({ success: false, error: { code: 'DUPLICATE', message: 'ชื่อตัวแปรนี้มีอยู่แล้ว' } }, { status: 409 })
    }

    const id = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join('')

    db.insert(globalVariables).values({
      id,
      name,
      value: String(value),
      description: description || null,
    }).run()

    await log('info', 'system', `สร้างตัวแปร "${name}"`, { userId: (session.user as { id?: string })?.id })

    return NextResponse.json({ success: true, data: { id, name, value, description } }, { status: 201 })
  } catch (error) {
    console.error('Error creating variable:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}