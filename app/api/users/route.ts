import { NextResponse } from 'next/server'
import { db, users } from '@/lib/db'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { auth } from '@/lib/auth/config'

export async function GET() {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const user = session.user as { role?: string }
    if (user?.role !== 'admin') {
      return NextResponse.json({ success: false, error: { code: 'FORBIDDEN', message: 'สิทธิ์ไม่เพียงพอ' } }, { status: 403 })
    }

    const allUsers = db.select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      role: users.role,
      isActive: users.isActive,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    }).from(users).all()

    return NextResponse.json({ success: true, data: allUsers })
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const user = session.user as { role?: string }
    if (user?.role !== 'admin') {
      return NextResponse.json({ success: false, error: { code: 'FORBIDDEN', message: 'สิทธิ์ไม่เพียงพอ' } }, { status: 403 })
    }

    const body = await request.json()
    const { username, password, displayName, role } = body

    if (!username || !password || !displayName) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'กรุณากรอกข้อมูลให้ครบถ้วน' } }, { status: 400 })
    }

    const existing = db.select({ id: users.id }).from(users).where(eq(users.username, username)).get()
    if (existing) {
      return NextResponse.json({ success: false, error: { code: 'DUPLICATE', message: 'ชื่อผู้ใช้นี้มีอยู่แล้ว' } }, { status: 409 })
    }

    const hashedPassword = await bcrypt.hash(password, 12)
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join('')

    db.insert(users).values({
      id,
      username,
      password: hashedPassword,
      displayName,
      role: role || 'user',
      isActive: true,
    }).run()

    return NextResponse.json({ success: true, data: { id, username, displayName, role: role || 'user', isActive: true } }, { status: 201 })
  } catch (error) {
    console.error('Error creating user:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}