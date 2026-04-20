'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface AccessMacroConfigFormProps {
  config: Record<string, any>
  onChange: (config: Record<string, any>) => void
}

export function AccessMacroConfigForm({ config, onChange }: AccessMacroConfigFormProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="accessFilePath">ไฟล์ Access</Label>
        <Input
          id="accessFilePath"
          value={config.accessFilePath || ''}
          onChange={(e) => onChange({ ...config, accessFilePath: e.target.value })}
          placeholder="เช่น D:/Database/report.accdb"
        />
        <p className="text-xs text-muted-foreground">
          รองรับตัวแปร: {'{{DATE:YYYY-MM-DD}}'}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="macroName">ชื่อ Macro</Label>
        <Input
          id="macroName"
          value={config.macroName || ''}
          onChange={(e) => onChange({ ...config, macroName: e.target.value })}
          placeholder="เช่น mcrGenerateReport"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="timeout">Timeout (มิลลิวินาที)</Label>
        <Input
          id="timeout"
          type="number"
          value={config.timeout || 300000}
          onChange={(e) => onChange({ ...config, timeout: parseInt(e.target.value) })}
        />
        <p className="text-xs text-muted-foreground">
          ค่าเริ่มต้น: 300000 (5 นาที)
        </p>
      </div>
    </div>
  )
}
