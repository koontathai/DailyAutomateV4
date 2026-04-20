import { NextResponse } from 'next/server'
import { db, systemSettings } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'

export async function GET() {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const settings = db.select().from(systemSettings).all()
    const settingsMap: Record<string, string> = {}
    for (const s of settings) {
      settingsMap[s.key] = s.value
    }

    return NextResponse.json({ success: true, data: settingsMap })
  } catch (error) {
    console.error('Error fetching settings:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const user = session.user as { role?: string }
    if (user?.role !== 'admin') {
      return NextResponse.json({ success: false, error: { code: 'FORBIDDEN', message: 'สิทธิ์ไม่เพียงพอ' } }, { status: 403 })
    }

    const body = await request.json() as Record<string, string>

    for (const [key, value] of Object.entries(body)) {
      const existing = db.select({ key: systemSettings.key }).from(systemSettings).where(eq(systemSettings.key, key)).get()

      if (existing) {
        db.update(systemSettings).set({ value: String(value), updatedAt: new Date().toISOString() }).where(eq(systemSettings.key, key)).run()
      } else {
        db.insert(systemSettings).values({ key, value: String(value) }).run()
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating settings:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}