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

    const botTokenSetting = db.select().from(systemSettings).where(eq(systemSettings.key, 'telegram_bot_token')).get()
    if (!botTokenSetting?.value) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'ยังไม่ได้ตั้งค่า Bot Token' } }, { status: 400 })
    }

    const { startTelegramBot } = await import('@/lib/telegram-bot')
    startTelegramBot(botTokenSetting.value)
    const enabledSetting = db.select().from(systemSettings).where(eq(systemSettings.key, 'telegram_bot_enabled')).get()
    if (enabledSetting) {
      db.update(systemSettings).set({ value: 'true', updatedAt: new Date().toISOString() }).where(eq(systemSettings.key, 'telegram_bot_enabled')).run()
    } else {
      db.insert(systemSettings).values({ key: 'telegram_bot_enabled', value: 'true' }).run()
    }

    return NextResponse.json({ success: true, data: { message: 'เริ่ม Telegram Bot สำเร็จ' } })
  } catch (error) {
    console.error('Error starting telegram bot:', error)
    return NextResponse.json({ success: false, error: { code: 'INTERNAL_ERROR', message: `เริ่ม Bot ล้มเหลว: ${(error as Error).message}` } }, { status: 500 })
  }
}