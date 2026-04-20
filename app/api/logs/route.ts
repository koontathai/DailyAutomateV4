import { NextResponse } from 'next/server'
import { db, activityLogs } from '@/lib/db'
import { desc, eq, and, sql } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'

export async function GET(request: Request) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '50')
    const category = searchParams.get('category') || undefined
    const level = searchParams.get('level') || undefined

    const offset = (page - 1) * pageSize

    const conditions = []
    if (category) conditions.push(eq(activityLogs.category, category))
    if (level) conditions.push(eq(activityLogs.level, level))

    const logs = conditions.length > 0
      ? db.select().from(activityLogs).where(and(...conditions)).orderBy(desc(activityLogs.timestamp)).limit(pageSize).offset(offset).all()
      : db.select().from(activityLogs).orderBy(desc(activityLogs.timestamp)).limit(pageSize).offset(offset).all()

    const total = db.select({ count: sql<number>`count(*)` }).from(activityLogs).get()

    return NextResponse.json({
      success: true,
      data: logs,
      pagination: {
        page,
        pageSize,
        total: total?.count ?? 0,
        totalPages: Math.ceil((total?.count ?? 0) / pageSize),
      },
    })
  } catch (error) {
    console.error('Error fetching logs:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}