'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'

interface SqlToExcelConfigFormProps {
  config: Record<string, any>
  onChange: (config: Record<string, any>) => void
}

export function SqlToExcelConfigForm({ config, onChange }: SqlToExcelConfigFormProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="server">Server</Label>
          <Input
            id="server"
            value={config.server || ''}
            onChange={(e) => onChange({ ...config, server: e.target.value })}
            placeholder="เช่น 192.168.1.100"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="port">Port</Label>
          <Input
            id="port"
            type="number"
            value={config.port || 1433}
            onChange={(e) => onChange({ ...config, port: parseInt(e.target.value) })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="database">Database</Label>
          <Input
            id="database"
            value={config.database || ''}
            onChange={(e) => onChange({ ...config, database: e.target.value })}
            placeholder="ชื่อฐานข้อมูล"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="user">Username</Label>
          <Input
            id="user"
            value={config.user || ''}
            onChange={(e) => onChange({ ...config, user: e.target.value })}
            placeholder="SQL Username"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          value={config.password || ''}
          onChange={(e) => onChange({ ...config, password: e.target.value })}
          placeholder="SQL Password"
        />
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <Switch
            id="encrypt"
            checked={config.encrypt ?? false}
            onCheckedChange={(checked) => onChange({ ...config, encrypt: checked })}
          />
          <Label htmlFor="encrypt">Encrypt Connection</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="trustCert"
            checked={config.trustCert ?? false}
            onCheckedChange={(checked) => onChange({ ...config, trustCert: checked })}
          />
          <Label htmlFor="trustCert">Trust Server Certificate</Label>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="query">SQL Query</Label>
        <Textarea
          id="query"
          value={config.query || ''}
          onChange={(e) => onChange({ ...config, query: e.target.value })}
          placeholder="SELECT * FROM ..."
          className="font-mono min-h-[120px]"
        />
        <p className="text-xs text-muted-foreground">
          รองรับตัวแปรใน query: {'{{VAR:ชื่อตัวแปร}}'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="outputPath">Output Path</Label>
          <Input
            id="outputPath"
            value={config.outputPath || ''}
            onChange={(e) => onChange({ ...config, outputPath: e.target.value })}
            placeholder="เช่น D:/Reports/output.xlsx"
          />
          <p className="text-xs text-muted-foreground">
            รองรับตัวแปร: {'{{DATE:YYYY-MM-DD}}'}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="sheetName">Sheet Name (ไม่บังคับ)</Label>
          <Input
            id="sheetName"
            value={config.sheetName || ''}
            onChange={(e) => onChange({ ...config, sheetName: e.target.value })}
            placeholder="เช่น Data"
          />
        </div>
      </div>
    </div>
  )
}
