'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FolderConfigForm } from './config-forms/folder-config'
import { SqlToExcelConfigForm } from './config-forms/sql-to-excel-config'
import { EmailConfigForm } from './config-forms/email-config'
import { ExcelMacroConfigForm } from './config-forms/excel-macro-config'
import { AccessMacroConfigForm } from './config-forms/access-macro-config'
import type { Task } from '@/lib/db/schema'

const taskSchema = z.object({
  name: z.string().min(1, 'กรุณาระบุชื่อ Task'),
  description: z.string().optional(),
  type: z.enum(['folder_mgmt', 'sql_to_excel', 'send_email', 'excel_macro', 'access_macro']),
  onFailure: z.enum(['stop_job', 'continue']),
  config: z.record(z.any()),
})

type TaskFormData = z.infer<typeof taskSchema>

interface TaskFormProps {
  jobId: string
  task?: Task
  onSubmit: (data: TaskFormData) => Promise<void>
  onCancel: () => void
}

export function TaskForm({ jobId, task, onSubmit, onCancel }: TaskFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedType, setSelectedType] = useState<string>(task?.type || 'folder_mgmt')

  const form = useForm<TaskFormData>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      name: task?.name || '',
      description: task?.description || '',
      type: (task?.type as TaskFormData['type']) || 'folder_mgmt',
      onFailure: (task?.onFailure as 'stop_job' | 'continue') || 'stop_job',
      config: task?.config ? (typeof task.config === 'string' ? JSON.parse(task.config) : task.config) : {},
    },
  })

  const handleSubmit = async (data: TaskFormData) => {
    setIsSubmitting(true)
    try {
      await onSubmit(data)
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderConfigForm = () => {
    const config = form.watch('config')
    const onChange = (value: any) => {
      form.setValue('config', value, { shouldValidate: true })
    }

    switch (selectedType) {
      case 'folder_mgmt':
        return <FolderConfigForm config={config} onChange={onChange} />
      case 'sql_to_excel':
        return <SqlToExcelConfigForm config={config} onChange={onChange} />
      case 'send_email':
        return <EmailConfigForm config={config} onChange={onChange} />
      case 'excel_macro':
        return <ExcelMacroConfigForm config={config} onChange={onChange} />
      case 'access_macro':
        return <AccessMacroConfigForm config={config} onChange={onChange} />
      default:
        return null
    }
  }

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">ชื่อ Task</Label>
          <Input
            id="name"
            {...form.register('name')}
            placeholder="เช่น สร้างโฟลเดอร์รายงาน"
          />
          {form.formState.errors.name && (
            <p className="text-sm text-red-500">{form.formState.errors.name.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="type">ประเภท</Label>
          <Select
            value={selectedType}
            onValueChange={(value) => {
              setSelectedType(value)
              form.setValue('type', value as TaskFormData['type'], { shouldValidate: true })
            }}
            disabled={!!task}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="folder_mgmt">จัดการโฟลเดอร์</SelectItem>
              <SelectItem value="sql_to_excel">SQL → Excel</SelectItem>
              <SelectItem value="send_email">ส่งอีเมล</SelectItem>
              <SelectItem value="excel_macro">Excel Macro</SelectItem>
              <SelectItem value="access_macro">Access Macro</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">คำอธิบาย (ไม่บังคับ)</Label>
        <Textarea
          id="description"
          {...form.register('description')}
          placeholder="คำอธิบายเพิ่มเติม"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="onFailure">เมื่อเกิดข้อผิดพลาด</Label>
        <Select
          value={form.watch('onFailure')}
          onValueChange={(value) => form.setValue('onFailure', value as 'stop_job' | 'continue')}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="stop_job">หยุด Job ทันที</SelectItem>
            <SelectItem value="continue">ทำงาน Task ต่อไป</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border p-4 space-y-4">
        <h3 className="font-medium">การตั้งค่า Task</h3>
        {renderConfigForm()}
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          ยกเลิก
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'กำลังบันทึก...' : task ? 'บันทึก' : 'สร้าง Task'}
        </Button>
      </div>
    </form>
  )
}
