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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Plus, ArrowLeft, MoreVertical, Edit, Trash2, Play, Loader2, Calendar } from 'lucide-react'
import type { JobSchedule } from '@/lib/db/schema'

interface SchedulesPageProps {
  params: Promise<{ id: string }>
}

export default function SchedulesPage({ params }: SchedulesPageProps) {
  const router = useRouter()
  const [jobId, setJobId] = useState<string>('')
  const [schedules, setSchedules] = useState<JobSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState<JobSchedule | null>(null)
  const [nextRuns, setNextRuns] = useState<Record<string, string[]>>({})

  const [formData, setFormData] = useState({
    type: 'cron',
    expression: '',
    timezone: 'Asia/Bangkok',
    description: '',
    enabled: true,
  })

  useEffect(() => {
    params.then((p) => {
      setJobId(p.id)
    })
  }, [params])

  const fetchData = useCallback(async () => {
    if (!jobId) return
    try {
      const res = await fetch(`/api/jobs/${jobId}/schedules`)
      const data = await res.json()
      if (data.success) {
        setSchedules(data.data)
        data.data.forEach((s: JobSchedule) => {
          if (s.enabled && s.type === 'cron') {
            fetch(`/api/jobs/${jobId}/schedules/${s.id}/next-runs`)
              .then((res) => res.json())
              .then((data) => {
                if (data.success) {
                  setNextRuns((prev) => ({ ...prev, [s.id]: data.data }))
                }
              })
          }
        })
      }
    } catch (error) {
      console.error('Error fetching schedules:', error)
    } finally {
      setLoading(false)
    }
  }, [jobId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleCreate = async () => {
    try {
      const res = await fetch(`/api/jobs/${jobId}/schedules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        setAddOpen(false)
        resetForm()
        fetchData()
      }
    } catch (error) {
      console.error('Error creating schedule:', error)
    }
  }

  const handleUpdate = async () => {
    if (!editingSchedule) return
    try {
      const res = await fetch(`/api/jobs/${jobId}/schedules/${editingSchedule.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        setEditOpen(false)
        setEditingSchedule(null)
        resetForm()
        fetchData()
      }
    } catch (error) {
      console.error('Error updating schedule:', error)
    }
  }

  const handleDelete = async (scheduleId: string) => {
    if (!confirm('คุณแน่ใจหรือไม่ว่าต้องการลบ Schedule นี้?')) return
    try {
      const res = await fetch(`/api/jobs/${jobId}/schedules/${scheduleId}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        fetchData()
      }
    } catch (error) {
      console.error('Error deleting schedule:', error)
    }
  }

  const handleToggle = async (scheduleId: string) => {
    try {
      const res = await fetch(`/api/jobs/${jobId}/schedules/${scheduleId}/toggle`, { method: 'PATCH' })
      const data = await res.json()
      if (data.success) {
        fetchData()
      }
    } catch (error) {
      console.error('Error toggling schedule:', error)
    }
  }

  const resetForm = () => {
    setFormData({
      type: 'cron',
      expression: '',
      timezone: 'Asia/Bangkok',
      description: '',
      enabled: true,
    })
  }

  const openEdit = (schedule: JobSchedule) => {
    setEditingSchedule(schedule)
    setFormData({
      type: schedule.type,
      expression: schedule.expression,
      timezone: schedule.timezone || 'Asia/Bangkok',
      description: schedule.description || '',
      enabled: schedule.enabled,
    })
    setEditOpen(true)
  }

  const formatScheduleLabel = (schedule: JobSchedule) => {
    if (schedule.type === 'cron') {
      return `Cron: ${schedule.expression}`
    }
    if (schedule.type === 'date') {
      return `ครั้งเดียว: ${new Date(schedule.expression).toLocaleString('th-TH')}`
    }
    if (schedule.type === 'interval') {
      return `ทุก: ${schedule.expression}`
    }
    return schedule.expression
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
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
            <h1 className="text-2xl font-bold">จัดการตารางเวลา</h1>
            <p className="text-muted-foreground">กำหนดเวลาการทำงานของ Job</p>
          </div>
        </div>
        <Button onClick={() => { resetForm(); setAddOpen(true) }}>
          <Plus className="h-4 w-4 mr-1" /> เพิ่มตารางเวลา
        </Button>
      </div>

      {schedules.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            ยังไม่มีตารางเวลา กดปุ่ม "เพิ่มตารางเวลา" เพื่อเริ่ม
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {schedules.map((schedule) => (
            <Card key={schedule.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1">
                    <Calendar className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{formatScheduleLabel(schedule)}</p>
                        <Badge variant={schedule.enabled ? 'default' : 'secondary'}>
                          {schedule.enabled ? 'เปิด' : 'ปิด'}
                        </Badge>
                      </div>
                      {schedule.description && (
                        <p className="text-sm text-muted-foreground mt-1">{schedule.description}</p>
                      )}
                      {nextRuns[schedule.id] && nextRuns[schedule.id].length > 0 && (
                        <p className="text-xs text-muted-foreground mt-1">
                          รันครั้งถัดไป: {new Date(nextRuns[schedule.id][0]).toLocaleString('th-TH')}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={schedule.enabled}
                      onCheckedChange={() => handleToggle(schedule.id)}
                    />
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(schedule)}>
                          <Edit className="h-4 w-4 mr-2" />
                          แก้ไข
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-red-600"
                          onClick={() => handleDelete(schedule.id)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          ลบ
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>เพิ่มตารางเวลาใหม่</DialogTitle>
          </DialogHeader>
          <ScheduleForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleCreate}
            onCancel={() => { setAddOpen(false); resetForm() }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>แก้ไขตารางเวลา</DialogTitle>
          </DialogHeader>
          <ScheduleForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleUpdate}
            onCancel={() => { setEditOpen(false); setEditingSchedule(null); resetForm() }}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface ScheduleFormProps {
  formData: {
    type: string
    expression: string
    timezone: string
    description: string
    enabled: boolean
  }
  setFormData: (data: any) => void
  onSubmit: () => void
  onCancel: () => void
}

function ScheduleForm({ formData, setFormData, onSubmit, onCancel }: ScheduleFormProps) {
  const updateField = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }))
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>ประเภท</Label>
        <Select value={formData.type} onValueChange={(v) => updateField('type', v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cron">Cron (ซ้ำตามกำหนด)</SelectItem>
            <SelectItem value="date">Date (ครั้งเดียว)</SelectItem>
            <SelectItem value="interval">Interval (ทุกช่วงเวลา)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="expression">
          {formData.type === 'cron' && 'Cron Expression'}
          {formData.type === 'date' && 'วันที่และเวลา'}
          {formData.type === 'interval' && 'ช่วงเวลา'}
        </Label>
        <Input
          id="expression"
          value={formData.expression}
          onChange={(e) => updateField('expression', e.target.value)}
          placeholder={
            formData.type === 'cron' ? 'เช่น 0 8 * * 1-5' :
            formData.type === 'date' ? 'เช่น 2026-12-31T23:59:00' :
            'เช่น 5m, 1h, 30s'
          }
        />
        {formData.type === 'cron' && (
          <p className="text-xs text-muted-foreground">
            ตัวอย่าง: 0 8 * * 1-5 (ทุกวันจันทร์-ศุกร์ 08:00), 0 */2 * * * (ทุก 2 ชั่วโมง)
          </p>
        )}
        {formData.type === 'interval' && (
          <p className="text-xs text-muted-foreground">
            ตัวอย่าง: 5m (ทุก 5 นาที), 1h (ทุก 1 ชั่วโมง), 30s (ทุก 30 วินาที)
          </p>
        )}
      </div>

      {formData.type === 'cron' && (
        <div className="space-y-2">
          <Label htmlFor="timezone">Timezone</Label>
          <Select value={formData.timezone} onValueChange={(v) => updateField('timezone', v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Asia/Bangkok">Asia/Bangkok (UTC+7)</SelectItem>
              <SelectItem value="UTC">UTC</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="description">คำอธิบาย (ไม่บังคับ)</Label>
        <Input
          id="description"
          value={formData.description}
          onChange={(e) => updateField('description', e.target.value)}
          placeholder="เช่น รันรายงานทุกเช้า"
        />
      </div>

      <div className="flex items-center gap-2">
        <Switch
          id="enabled"
          checked={formData.enabled}
          onCheckedChange={(v) => updateField('enabled', v)}
        />
        <Label htmlFor="enabled">เปิดใช้งาน</Label>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>ยกเลิก</Button>
        <Button onClick={onSubmit}>บันทึก</Button>
      </div>
    </div>
  )
}
