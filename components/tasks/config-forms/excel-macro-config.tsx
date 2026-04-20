'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface ExcelMacroConfigFormProps {
  config: Record<string, any>
  onChange: (config: Record<string, any>) => void
}

export function ExcelMacroConfigForm({ config, onChange }: ExcelMacroConfigFormProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="excelFilePath">ไฟล์ Excel</Label>
        <Input
          id="excelFilePath"
          value={config.excelFilePath || ''}
          onChange={(e) => onChange({ ...config, excelFilePath: e.target.value })}
          placeholder="เช่น D:/Reports/template.xlsx"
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
          placeholder="เช่น Module1.RunReport"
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
