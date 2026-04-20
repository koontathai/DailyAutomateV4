'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Plus, Trash2 } from 'lucide-react'

interface EmailConfigFormProps {
  config: Record<string, any>
  onChange: (config: Record<string, any>) => void
}

export function EmailConfigForm({ config, onChange }: EmailConfigFormProps) {
  const attachments = config.attachments || []

  const addAttachment = () => {
    onChange({ ...config, attachments: [...attachments, { path: '' }] })
  }

  const removeAttachment = (index: number) => {
    const newAttachments = attachments.filter((_: any, i: number) => i !== index)
    onChange({ ...config, attachments: newAttachments })
  }

  const updateAttachment = (index: number, path: string) => {
    const newAttachments = [...attachments]
    newAttachments[index] = { path }
    onChange({ ...config, attachments: newAttachments })
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border p-3 space-y-3">
        <h4 className="font-medium text-sm">SMTP Server</h4>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="smtpHost">SMTP Host</Label>
            <Input
              id="smtpHost"
              value={config.smtpHost || ''}
              onChange={(e) => onChange({ ...config, smtpHost: e.target.value })}
              placeholder="เช่น smtp.gmail.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="smtpPort">SMTP Port</Label>
            <Input
              id="smtpPort"
              type="number"
              value={config.smtpPort || 587}
              onChange={(e) => onChange({ ...config, smtpPort: parseInt(e.target.value) })}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="smtpSecure"
            checked={config.smtpSecure ?? false}
            onCheckedChange={(checked) => onChange({ ...config, smtpSecure: checked })}
          />
          <Label htmlFor="smtpSecure">ใช้ SSL/TLS</Label>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="smtpUser">SMTP Username</Label>
            <Input
              id="smtpUser"
              value={config.smtpUser || ''}
              onChange={(e) => onChange({ ...config, smtpUser: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="smtpPass">SMTP Password</Label>
            <Input
              id="smtpPass"
              type="password"
              value={config.smtpPass || ''}
              onChange={(e) => onChange({ ...config, smtpPass: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="from">From (อีเมลผู้ส่ง)</Label>
        <Input
          id="from"
          value={config.from || ''}
          onChange={(e) => onChange({ ...config, from: e.target.value })}
          placeholder="noreply@example.com"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="to">To (อีเมลผู้รับ)</Label>
        <Input
          id="to"
          value={config.to || ''}
          onChange={(e) => onChange({ ...config, to: e.target.value })}
          placeholder="user@example.com"
        />
        <p className="text-xs text-muted-foreground">
          คั่นหลายอีเมลด้วย comma (,) รองรับตัวแปร
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="cc">CC (ไม่บังคับ)</Label>
          <Input
            id="cc"
            value={config.cc || ''}
            onChange={(e) => onChange({ ...config, cc: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bcc">BCC (ไม่บังคับ)</Label>
          <Input
            id="bcc"
            value={config.bcc || ''}
            onChange={(e) => onChange({ ...config, bcc: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="subject">หัวข้ออีเมล</Label>
        <Input
          id="subject"
          value={config.subject || ''}
          onChange={(e) => onChange({ ...config, subject: e.target.value })}
          placeholder="รายงานประจำวัน {{DATE:YYYY-MM-DD}}"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="body">เนื้อหาอีเมล (HTML)</Label>
        <Textarea
          id="body"
          value={config.body || ''}
          onChange={(e) => onChange({ ...config, body: e.target.value })}
          placeholder="<p>เรียน ผู้เกี่ยวข้อง</p>"
          className="min-h-[120px]"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>ไฟล์แนบ</Label>
          <Button type="button" variant="outline" size="sm" onClick={addAttachment}>
            <Plus className="h-4 w-4 mr-1" /> เพิ่มไฟล์
          </Button>
        </div>
        {attachments.map((att: any, index: number) => (
          <div key={index} className="flex gap-2">
            <Input
              value={att.path || ''}
              onChange={(e) => updateAttachment(index, e.target.value)}
              placeholder="พาธไฟล์ เช่น D:/Reports/report.pdf"
            />
            <Button type="button" variant="ghost" size="sm" onClick={() => removeAttachment(index)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}
