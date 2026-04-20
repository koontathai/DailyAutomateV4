'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Plus, Pencil, Trash2 } from 'lucide-react'

interface Variable {
  id: string
  name: string
  value: string
  description: string | null
  createdAt: string
  updatedAt: string
}

export default function VariablesPage() {
  const [variables, setVariables] = useState<Variable[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingVar, setEditingVar] = useState<Variable | null>(null)
  const [form, setForm] = useState({ name: '', value: '', description: '' })

  const fetchVariables = async () => {
    try {
      const res = await fetch('/api/variables')
      const data = await res.json()
      if (data.success) setVariables(data.data)
    } catch (error) {
      console.error('Error fetching variables:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchVariables()
  }, [])

  const openCreateDialog = () => {
    setEditingVar(null)
    setForm({ name: '', value: '', description: '' })
    setDialogOpen(true)
  }

  const openEditDialog = (variable: Variable) => {
    setEditingVar(variable)
    setForm({ name: variable.name, value: variable.value, description: variable.description || '' })
    setDialogOpen(true)
  }

  const handleSubmit = async () => {
    if (!form.name || form.value === undefined) return

    try {
      if (editingVar) {
        const res = await fetch(`/api/variables/${editingVar.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        })
        const data = await res.json()
        if (!data.success) {
          alert(data.error?.message || 'เกิดข้อผิดพลาด')
          return
        }
      } else {
        const res = await fetch('/api/variables', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        })
        const data = await res.json()
        if (!data.success) {
          alert(data.error?.message || 'เกิดข้อผิดพลาด')
          return
        }
      }

      setDialogOpen(false)
      fetchVariables()
    } catch (error) {
      console.error('Error saving variable:', error)
      alert('เกิดข้อผิดพลาด')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('ต้องการลบตัวแปรนี้?')) return

    try {
      const res = await fetch(`/api/variables/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        fetchVariables()
      } else {
        alert(data.error?.message || 'เกิดข้อผิดพลาด')
      }
    } catch (error) {
      console.error('Error deleting variable:', error)
    }
  }

  return (
    <div className='p-6 space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-3xl font-bold'>ตัวแปรระบบ</h1>
          <p className='text-muted-foreground'>จัดการตัวแปรที่ใช้ในระบบ (เช่น &#123;&#123;CUSTOM:varName&#125;&#125;)</p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className='mr-2 h-4 w-4' />
          เพิ่มตัวแปร
        </Button>
      </div>

      <div className='rounded-xl border bg-card'>
        {loading ? (
          <p className='p-6 text-muted-foreground'>กำลังโหลด...</p>
        ) : variables.length === 0 ? (
          <p className='p-6 text-muted-foreground'>ยังไม่มีตัวแปร</p>
        ) : (
          <div>
            <div className='grid grid-cols-[1fr_1fr_1fr_100px] gap-4 border-b p-4 font-medium text-muted-foreground text-sm'>
              <div>ชื่อตัวแปร</div>
              <div>ค่า</div>
              <div>คำอธิบาย</div>
              <div className='text-right'>จัดการ</div>
            </div>
            {variables.map((variable) => (
              <div key={variable.id} className='grid grid-cols-[1fr_1fr_1fr_100px] gap-4 border-b p-4 last:border-0'>
                <div className='font-mono text-sm font-medium'>{variable.name}</div>
                <div className='font-mono text-sm truncate'>{variable.value}</div>
                <div className='text-sm text-muted-foreground'>{variable.description || '-'}</div>
                <div className='flex justify-end gap-2'>
                  <Button variant='ghost' size='icon' onClick={() => openEditDialog(variable)}>
                    <Pencil className='h-4 w-4' />
                  </Button>
                  <Button variant='ghost' size='icon' onClick={() => handleDelete(variable.id)}>
                    <Trash2 className='h-4 w-4 text-red-500' />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className='rounded-xl border bg-card p-4'>
        <h3 className='font-semibold mb-2'>ตัวแปรวันที่/เวลาที่ใช้ได้ทั่วระบบ</h3>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-2 text-sm'>
          <div><code className='bg-muted px-1 rounded'>{'{{DATE:YYYY-MM-DD}}'}</code> — วันที่ปัจจุบัน</div>
          <div><code className='bg-muted px-1 rounded'>{'{{TIME:HH:mm:ss}}'}</code> — เวลาปัจจุบัน</div>
          <div><code className='bg-muted px-1 rounded'>{'{{DATE-1D:YYYY-MM-DD}}'}</code> — เมื่อวาน</div>
          <div><code className='bg-muted px-1 rounded'>{'{{DATE+1D:YYYY-MM-DD}}'}</code> — พรุ่งนี้</div>
          <div><code className='bg-muted px-1 rounded'>{'{{DATETIME:YYYY-MM-DD_HH-mm}}'}</code> — วันที่และเวลา</div>
          <div><code className='bg-muted px-1 rounded'>{'{{CUSTOM:varName}}'}</code> — ตัวแปรที่กำหนดเอง</div>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingVar ? 'แก้ไขตัวแปร' : 'เพิ่มตัวแปรใหม่'}</DialogTitle>
            <DialogDescription>
              {editingVar ? 'แก้ไขค่าตัวแปร' : 'สร้างตัวแปรใหม่ที่สามารถใช้ได้ทั่วระบบ'}
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-4'>
            <div className='space-y-2'>
              <Label htmlFor='name'>ชื่อตัวแปร</Label>
              <Input
                id='name'
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                disabled={!!editingVar}
                placeholder='เช่น REPORT_PATH'
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='value'>ค่า</Label>
              <Textarea
                id='value'
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                placeholder='ค่าของตัวแปร'
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='description'>คำอธิบาย</Label>
              <Input
                id='description'
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder='คำอธิบาย (ไม่จำเป็น)'
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant='outline' onClick={() => setDialogOpen(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleSubmit}>
              {editingVar ? 'บันทึก' : 'สร้าง'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}