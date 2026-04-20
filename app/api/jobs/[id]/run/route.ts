import { NextResponse } from 'next/server'
import { db, jobs } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { executeJob } from '@/lib/engine/executor'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const { id } = await params
    const job = db.select().from(jobs).where(eq(jobs.id, id)).get()

    if (!job) {
      return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'ไม่พบงาน' } }, { status: 404 })
    }

    if (!job.isActive) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'งานนี้ถูกปิดใช้งาน' } }, { status: 400 })
    }

    const userId = (session.user as { id?: string })?.id
    await executeJob(id, 'manual', userId)

    return NextResponse.json({ success: true, data: { message: 'เริ่มรันงานแล้ว' } })
  } catch (error: any) {
    console.error('Error running job:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: error.message || 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}
