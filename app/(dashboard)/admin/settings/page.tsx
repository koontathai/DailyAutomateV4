'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function SettingsPage() {
  const { data: session } = useSession()
  const currentUser = session?.user as { role?: string } | undefined
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const [telegramBotToken, setTelegramBotToken] = useState('')
  const [telegramChatIds, setTelegramChatIds] = useState('')
  const [defaultTimezone, setDefaultTimezone] = useState('Asia/Bangkok')

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings')
      const data = await res.json()
      if (data.success) {
        setSettings(data.data)
        setTelegramBotToken(data.data.telegram_bot_token || '')
        setTelegramChatIds(data.data.telegram_allowed_chat_ids || '[]')
        setDefaultTimezone(data.data.default_timezone || 'Asia/Bangkok')
      }
    } catch (error) {
      console.error('Error fetching settings:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  const handleSave = async () => {
    if (currentUser?.role !== 'admin') return
    setSaving(true)
    setMessage('')

    try {
      let chatIdsValue = telegramChatIds
      try {
        JSON.parse(telegramChatIds)
      } catch {
        chatIdsValue = JSON.stringify(telegramChatIds.split(',').map((s: string) => s.trim()).filter(Boolean))
      }

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegram_bot_token: telegramBotToken,
          telegram_allowed_chat_ids: chatIdsValue,
          default_timezone: defaultTimezone,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setMessage('บันทึกการตั้งค่าสำเร็จ')
        fetchSettings()
      } else {
        setMessage(data.error?.message || 'เกิดข้อผิดพลาด')
      }
    } catch {
      setMessage('เกิดข้อผิดพลาดในการบันทึก')
    } finally {
      setSaving(false)
    }
  }

  const handleTestTelegram = async () => {
    try {
      const chatId = JSON.parse(telegramChatIds)[0]
      const res = await fetch('/api/settings/telegram/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatId }),
      })
      const data = await res.json()
      if (data.success) {
        alert('ส่งข้อความทดสอบสำเร็จ!')
      } else {
        alert(`ส่งข้อความทดสอบล้มเหลว: ${data.error?.message || 'ไม่ทราบสาเหตุ'}`)
      }
    } catch {
      alert('เกิดข้อผิดพลาดในการส่งข้อความทดสอบ')
    }
  }

  const handleStartBot = async () => {
    try {
      const res = await fetch('/api/settings/telegram/start', { method: 'POST' })
      const data = await res.json()
      alert(data.success ? 'เริ่ม Telegram Bot สำเร็จ' : `ล้มเหลว: ${data.error?.message}`)
    } catch {
      alert('เกิดข้อผิดพลาด')
    }
  }

  const handleStopBot = async () => {
    try {
      const res = await fetch('/api/settings/telegram/stop', { method: 'POST' })
      const data = await res.json()
      alert(data.success ? 'หยุด Telegram Bot สำเร็จ' : `ล้มเหลว: ${data.error?.message}`)
    } catch {
      alert('เกิดข้อผิดพลาด')
    }
  }

  if (currentUser?.role !== 'admin') {
    return (
      <div className='p-6'>
        <p className='text-muted-foreground'>คุณไม่มีสิทธิ์เข้าถึงหน้านี้</p>
      </div>
    )
  }

  return (
    <div className='p-6 space-y-6'>
      <div>
        <h1 className='text-3xl font-bold'>ตั้งค่าระบบ</h1>
        <p className='text-muted-foreground'>จัดการการตั้งค่า Telegram Bot และระบบอื่นๆ</p>
      </div>

      {loading ? (
        <p className='text-muted-foreground'>กำลังโหลด...</p>
      ) : (
        <div className='space-y-6'>
          <Card>
            <CardHeader>
              <CardTitle>Telegram Bot</CardTitle>
              <CardDescription>ตั้งค่า Telegram Bot สำหรับควบคุมและแจ้งเตือน</CardDescription>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div className='space-y-2'>
                <Label htmlFor='bot-token'>Bot Token</Label>
                <Input
                  id='bot-token'
                  type='password'
                  value={telegramBotToken}
                  onChange={(e) => setTelegramBotToken(e.target.value)}
                  placeholder='123456:ABC-DEF...'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='chat-ids'>Allowed Chat IDs (JSON Array หรือคั่นด้วยคอมม่า)</Label>
                <Input
                  id='chat-ids'
                  value={telegramChatIds}
                  onChange={(e) => setTelegramChatIds(e.target.value)}
                  placeholder='เช่น [123456789] หรือ 123456789,987654321'
                />
              </div>
              <div className='flex gap-2'>
                <Button variant='outline' onClick={handleTestTelegram} disabled={!telegramBotToken}>
                  ทดสอบส่งข้อความ
                </Button>
                <Button variant='outline' onClick={handleStartBot} disabled={!telegramBotToken}>
                  เริ่ม Bot
                </Button>
                <Button variant='outline' onClick={handleStopBot}>
                  หยุด Bot
                </Button>
              </div>
              <p className='text-sm text-muted-foreground'>
                สถานะปัจจุบัน: {settings.telegram_bot_enabled === 'true' ? '🟢 กำลังทำงาน' : '🔴 หยุดทำงาน'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>ค่าเริ่มต้น</CardTitle>
              <CardDescription>ตั้งค่าเขตเวลาและค่าเริ่มต้นอื่นๆ</CardDescription>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div className='space-y-2'>
                <Label htmlFor='timezone'>เขตเวลา (Timezone)</Label>
                <Input
                  id='timezone'
                  value={defaultTimezone}
                  onChange={(e) => setDefaultTimezone(e.target.value)}
                  placeholder='Asia/Bangkok'
                />
              </div>
            </CardContent>
          </Card>

          {message && (
            <p className={`text-sm ${message.includes('สำเร็จ') ? 'text-green-600' : 'text-red-600'}`}>
              {message}
            </p>
          )}

          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
          </Button>
        </div>
      )}
    </div>
  )
}