import { NextResponse } from 'next/server'
import { db, jobs } from '@/lib/db'
import { eq, desc } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { log } from '@/lib/logger'

export async function GET() {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const allJobs = db.select().from(jobs).orderBy(desc(jobs.createdAt)).all()

    return NextResponse.json({ success: true, data: allJobs })
  } catch (error) {
    console.error('Error fetching jobs:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const user = session.user as { id?: string; role?: string }
    const body = await request.json()
    const { name, description, notifyEmail, notifyEmailConfig, notifyEmailRecipients, notifyOnSuccess, notifyOnFailure, notifyTelegram, telegramChatId } = body

    if (!name) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุชื่องาน' } }, { status: 400 })
    }

    const id = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join('')

    db.insert(jobs).values({
      id,
      name,
      description: description || null,
      isActive: true,
      notifyEmail: notifyEmail ?? false,
      notifyEmailConfig: notifyEmailConfig ? JSON.stringify(notifyEmailConfig) : null,
      notifyEmailRecipients: notifyEmailRecipients || null,
      notifyOnSuccess: notifyOnSuccess ?? false,
      notifyOnFailure: notifyOnFailure ?? true,
      notifyTelegram: notifyTelegram ?? false,
      telegramChatId: telegramChatId || null,
      createdBy: user?.id || null,
    }).run()

    await log('info', 'job', `สร้างงาน "${name}"`, { userId: user?.id, jobId: id })

    const newJob = db.select().from(jobs).where(eq(jobs.id, id)).get()

    return NextResponse.json({ success: true, data: newJob }, { status: 201 })
  } catch (error) {
    console.error('Error creating job:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' } }, { status: 500 })
  }
}