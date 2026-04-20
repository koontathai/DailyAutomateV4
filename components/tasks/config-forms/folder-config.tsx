'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

interface FolderConfigFormProps {
  config: Record<string, any>
  onChange: (config: Record<string, any>) => void
}

export function FolderConfigForm({ config, onChange }: FolderConfigFormProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>การดำเนินการ</Label>
        <RadioGroup
          value={config.action || 'create'}
          onValueChange={(value) => onChange({ ...config, action: value })}
          className="flex gap-4"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="create" id="create" />
            <Label htmlFor="create">สร้างโฟลเดอร์</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="delete" id="delete" />
            <Label htmlFor="delete">ลบโฟลเดอร์</Label>
          </div>
        </RadioGroup>
      </div>

      <div className="space-y-2">
        <Label htmlFor="path">พาธโฟลเดอร์</Label>
        <Input
          id="path"
          value={config.path || ''}
          onChange={(e) => onChange({ ...config, path: e.target.value })}
          placeholder="เช่น D:/Reports/{{DATE:YYYY-MM-DD}}"
        />
        <p className="text-xs text-muted-foreground">
          รองรับตัวแปร: {'{{DATE:YYYY-MM-DD}}'}, {'{{DATETIME:YYYY-MM-DD HH:mm:ss}}'}, {'{{VAR:ชื่อตัวแปร}}'}
        </p>
      </div>
    </div>
  )
}
