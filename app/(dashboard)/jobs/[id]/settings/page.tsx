'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { ArrowLeft, Loader2, Save } from 'lucide-react'
import type { Job } from '@/lib/db/schema'

interface SettingsPageProps {
  params: Promise<{ id: string }>
}

export default function SettingsPage({ params }: SettingsPageProps) {
  const router = useRouter()
  const [jobId, setJobId] = useState<string>('')
  const [job, setJob] = useState<Job | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isActive: true,
    notifyEmail: false,
    notifyEmailRecipients: '',
    notifyOnSuccess: false,
    notifyOnFailure: true,
    notifyTelegram: false,
    telegramChatId: '',
  })

  useEffect(() => {
    params.then((p) => {
      setJobId(p.id)
    })
  }, [params])

  const fetchData = useCallback(async () => {
    if (!jobId) return
    try {
      const res = await fetch(`/api/jobs/${jobId}`)
      const data = await res.json()
      if (data.success) {
        setJob(data.data)
        setFormData({
          name: data.data.name || '',
          description: data.data.description || '',
          isActive: data.data.isActive ?? true,
          notifyEmail: data.data.notifyEmail ?? false,
          notifyEmailRecipients: data.data.notifyEmailRecipients || '',
          notifyOnSuccess: data.data.notifyOnSuccess ?? false,
          notifyOnFailure: data.data.notifyOnFailure ?? true,
          notifyTelegram: data.data.notifyTelegram ?? false,
          telegramChatId: data.data.telegramChatId || '',
        })
      }
    } catch (error) {
      console.error('Error fetching job:', error)
    } finally {
      setLoading(false)
    }
  }, [jobId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch(`/api/jobs/${jobId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        toast.success('บันทึกการตั้งค่าสำเร็จ')
        fetchData()
      }
    } catch (error) {
      console.error('Error saving settings:', error)
      toast.error('เกิดข้อผิดพลาดในการบันทึก')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('คุณแน่ใจหรือไม่ว่าต้องการลบ Job นี้? การกระทำนี้ไม่สามารถย้อนกลับได้')) return
    try {
      const res = await fetch(`/api/jobs/${jobId}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        toast.success('ลบ Job สำเร็จ')
        router.push('/jobs')
      }
    } catch (error) {
      console.error('Error deleting job:', error)
      toast.error('เกิดข้อผิดพลาดในการลบ')
    }
  }

  const updateField = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!job) {
    return (
      <div className="p-6">
        <div className="text-center">
          <h2 className="text-xl font-semibold">ไม่พบงาน</h2>
          <Button asChild className="mt-4">
            <Link href="/jobs">กลับหน้ารายการ</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/jobs/${jobId}`}>
              <ArrowLeft className="h-4 w-4 mr-1" /> กลับ
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">ตั้งค่า Job</h1>
            <p className="text-muted-foreground">{job.name}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="destructive" onClick={handleDelete}>ลบ Job</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-1" />
            )}
            {saving ? 'กำลังบันทึก...' : 'บันทึก'}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>ข้อมูลทั่วไป</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">ชื่องาน</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => updateField('name', e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">คำอธิบาย</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => updateField('description', e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id="isActive"
              checked={formData.isActive}
              onCheckedChange={(v) => updateField('isActive', v)}
            />
            <Label htmlFor="isActive">เปิดใช้งาน Job</Label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>การแจ้งเตือนทางอีเมล</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Switch
              id="notifyEmail"
              checked={formData.notifyEmail}
              onCheckedChange={(v) => updateField('notifyEmail', v)}
            />
            <Label htmlFor="notifyEmail">เปิดใช้งานการแจ้งเตือนทางอีเมล</Label>
          </div>

          {formData.notifyEmail && (
            <>
              <div className="space-y-2">
                <Label htmlFor="recipients">ผู้รับอีเมล (คั่นด้วย comma)</Label>
                <Input
                  id="recipients"
                  value={formData.notifyEmailRecipients}
                  onChange={(e) => updateField('notifyEmailRecipients', e.target.value)}
                  placeholder="user1@example.com, user2@example.com"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Switch
                    id="notifyOnSuccess"
                    checked={formData.notifyOnSuccess}
                    onCheckedChange={(v) => updateField('notifyOnSuccess', v)}
                  />
                  <Label htmlFor="notifyOnSuccess">แจ้งเตือนเมื่อสำเร็จ</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="notifyOnFailure"
                    checked={formData.notifyOnFailure}
                    onCheckedChange={(v) => updateField('notifyOnFailure', v)}
                  />
                  <Label htmlFor="notifyOnFailure">แจ้งเตือนเมื่อล้มเหลว</Label>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>การแจ้งเตือนทาง Telegram</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Switch
              id="notifyTelegram"
              checked={formData.notifyTelegram}
              onCheckedChange={(v) => updateField('notifyTelegram', v)}
            />
            <Label htmlFor="notifyTelegram">เปิดใช้งานการแจ้งเตือนทาง Telegram</Label>
          </div>

          {formData.notifyTelegram && (
            <div className="space-y-2">
              <Label htmlFor="telegramChatId">Telegram Chat ID</Label>
              <Input
                id="telegramChatId"
                value={formData.telegramChatId}
                onChange={(e) => updateField('telegramChatId', e.target.value)}
                placeholder="เช่น -1001234567890"
              />
              <p className="text-xs text-muted-foreground">
                Chat ID ของกลุ่มหรือผู้ใช้ที่ต้องการส่งข้อความแจ้งเตือน
              </p>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Switch
                id="tgNotifyOnSuccess"
                checked={formData.notifyOnSuccess}
                onCheckedChange={(v) => updateField('notifyOnSuccess', v)}
              />
              <Label htmlFor="tgNotifyOnSuccess">แจ้งเตือนเมื่อสำเร็จ</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="tgNotifyOnFailure"
                checked={formData.notifyOnFailure}
                onCheckedChange={(v) => updateField('notifyOnFailure', v)}
              />
              <Label htmlFor="tgNotifyOnFailure">แจ้งเตือนเมื่อล้มเหลว</Label>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
