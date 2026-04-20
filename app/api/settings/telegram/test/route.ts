import { NextResponse } from 'next/server'
import { db, systemSettings } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth/config'
import { decrypt } from '@/lib/utils/crypto'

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

    const { Bot } = await import('grammy')
    const botTokenSetting = db.select().from(systemSettings).where(eq(systemSettings.key, 'telegram_bot_token')).get()
    const chatIdSetting = db.select().from(systemSettings).where(eq(systemSettings.key, 'telegram_allowed_chat_ids')).get()

    if (!botTokenSetting?.value) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'ยังไม่ได้ตั้งค่า Bot Token' } }, { status: 400 })
    }

    const body = await request.json().catch(() => ({}))
    const testChatId = body?.chatId

    if (!testChatId && !chatIdSetting?.value) {
      return NextResponse.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'กรุณาระบุ Chat ID' } }, { status: 400 })
    }

    const targetChatId = testChatId || JSON.parse(chatIdSetting!.value)[0]

    const botToken = decrypt(botTokenSetting.value)
    const bot = new Bot(botToken)
    await bot.api.sendMessage(targetChatId, '✅ Telegram Bot ทดสอบการเชื่อมต่อสำเร็จ - DailyAutomate V4')

    return NextResponse.json({ success: true, data: { message: 'ส่งข้อความทดสอบสำเร็จ' } })
  } catch (error) {
    console.error('Error sending test message:', error)
    return NextResponse.json({ success: false, error: { code: 'TELEGRAM_ERROR', message: `ส่งข้อความทดสอบล้มเหลว: ${(error as Error).message}` } }, { status: 500 })
  }
}