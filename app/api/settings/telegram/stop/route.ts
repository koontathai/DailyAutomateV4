import { NextResponse } from 'next/server'
import { db, systemSettings } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'

export async function POST() {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'กรุณาเข้าสู่ระบบ' } }, { status: 401 })
    }

    const user = session.user as { role?: string }
    if (user?.role !== 'admin') {
      return NextResponse.json({ success: false, error: { code: 'FORBIDDEN', message: 'สิทธิ์ไม่เพียงพอ' } }, { status: 403 })
    }

    const { stopTelegramBot } = await import('@/lib/telegram-bot')
    stopTelegramBot()

    const enabledSetting = db.select().from(systemSettings).where(eq(systemSettings.key, 'telegram_bot_enabled')).get()
    if (enabledSetting) {
      db.update(systemSettings).set({ value: 'false', updatedAt: new Date().toISOString() }).where(eq(systemSettings.key, 'telegram_bot_enabled')).run()
    } else {
      db.insert(systemSettings).values({ key: 'telegram_bot_enabled', value: 'false' }).run()
    }

    return NextResponse.json({ success: true, data: { message: 'หยุด Telegram Bot สำเร็จ' } })
  } catch (error) {
    console.error('Error stopping telegram bot:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'หยุด Bot ล้มเหลว' } }, { status: 500 })
  }
}