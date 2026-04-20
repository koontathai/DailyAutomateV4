'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { UserPlus, Pencil, Trash2 } from 'lucide-react'

interface UserItem {
  id: string
  username: string
  displayName: string
  role: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export default function UsersPage() {
  const { data: session } = useSession()
  const currentUser = session?.user as { role?: string; id?: string } | undefined
  const [users, setUsers] = useState<UserItem[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<UserItem | null>(null)
  const [form, setForm] = useState({
    username: '',
    password: '',
    displayName: '',
    role: 'user',
    isActive: true,
  })

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users')
      const data = await res.json()
      if (data.success) setUsers(data.data)
    } catch (error) {
      console.error('Error fetching users:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const openCreateDialog = () => {
    setEditingUser(null)
    setForm({ username: '', password: '', displayName: '', role: 'user', isActive: true })
    setDialogOpen(true)
  }

  const openEditDialog = (user: UserItem) => {
    setEditingUser(user)
    setForm({
      username: user.username,
      password: '',
      displayName: user.displayName,
      role: user.role,
      isActive: user.isActive,
    })
    setDialogOpen(true)
  }

  const handleSubmit = async () => {
    if (!form.username || !form.displayName) return
    if (!editingUser && !form.password) return

    try {
      if (editingUser) {
        const body: Record<string, unknown> = {
          displayName: form.displayName,
          role: form.role,
          isActive: form.isActive,
        }
        if (form.password) body.password = form.password

        const res = await fetch(`/api/users/${editingUser.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        const data = await res.json()
        if (!data.success) {
          alert(data.error?.message || 'เกิดข้อผิดพลาด')
          return
        }
      } else {
        const res = await fetch('/api/users', {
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
      fetchUsers()
    } catch (error) {
      console.error('Error saving user:', error)
      alert('เกิดข้อผิดพลาด')
    }
  }

  const handleDelete = async (userId: string) => {
    if (!confirm('ต้องการลบผู้ใช้นี้?')) return

    try {
      const res = await fetch(`/api/users/${userId}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        fetchUsers()
      } else {
        alert(data.error?.message || 'เกิดข้อผิดพลาด')
      }
    } catch (error) {
      console.error('Error deleting user:', error)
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
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-3xl font-bold'>จัดการผู้ใช้งาน</h1>
          <p className='text-muted-foreground'>เพิ่ม แก้ไข ลบผู้ใช้งานในระบบ</p>
        </div>
        <Button onClick={openCreateDialog}>
          <UserPlus className='mr-2 h-4 w-4' />
          เพิ่มผู้ใช้
        </Button>
      </div>

      {loading ? (
        <p className='text-muted-foreground'>กำลังโหลด...</p>
      ) : (
        <div className='rounded-xl border'>
          <div className='grid grid-cols-[1fr_1fr_1fr_100px_80px_120px] gap-4 border-b p-4 font-medium text-muted-foreground text-sm'>
            <div>ชื่อผู้ใช้</div>
            <div>ชื่อแสดง</div>
            <div>บทบาท</div>
            <div>สถานะ</div>
            <div className='text-center'>ใช้งาน</div>
            <div className='text-right'>จัดการ</div>
          </div>
          {users.map((user) => (
            <div key={user.id} className='grid grid-cols-[1fr_1fr_1fr_100px_80px_120px] gap-4 border-b p-4 items-center last:border-0'>
              <div className='font-medium'>{user.username}</div>
              <div>{user.displayName}</div>
              <div>
                <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                  {user.role === 'admin' ? 'Admin' : 'User'}
                </Badge>
              </div>
              <div>
                <Badge variant={user.isActive ? 'default' : 'outline'}>
                  {user.isActive ? 'ใช้งาน' : 'ปิดใช้งาน'}
                </Badge>
              </div>
              <div className='text-center'>
                <Switch
                  checked={user.isActive}
                  disabled={user.id === currentUser?.id}
                  onCheckedChange={async (checked) => {
                    await fetch(`/api/users/${user.id}`, {
                      method: 'PUT',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ isActive: checked }),
                    })
                    fetchUsers()
                  }}
                />
              </div>
              <div className='flex justify-end gap-2'>
                <Button variant='ghost' size='icon' onClick={() => openEditDialog(user)}>
                  <Pencil className='h-4 w-4' />
                </Button>
                <Button
                  variant='ghost'
                  size='icon'
                  disabled={user.id === currentUser?.id}
                  onClick={() => handleDelete(user.id)}
                >
                  <Trash2 className='h-4 w-4 text-red-500' />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingUser ? 'แก้ไขผู้ใช้' : 'เพิ่มผู้ใช้ใหม่'}</DialogTitle>
            <DialogDescription>
              {editingUser ? 'แก้ไขข้อมูลผู้ใช้' : 'สร้างบัญชีผู้ใช้ใหม่ในระบบ'}
            </DialogDescription>
          </DialogHeader>
          <div className='space-y-4'>
            <div className='space-y-2'>
              <Label htmlFor='username'>ชื่อผู้ใช้</Label>
              <Input
                id='username'
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                disabled={!!editingUser}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='password'>
                รหัสผ่าน{editingUser ? ' (เว้นว่างหากไม่ต้องการเปลี่ยน)' : ''}
              </Label>
              <Input
                id='password'
                type='password'
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div className='space-y-2'>
              <Label htmlFor='displayName'>ชื่อแสดง</Label>
              <Input
                id='displayName'
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              />
            </div>
            <div className='space-y-2'>
              <Label>บทบาท</Label>
              <Select value={form.role} onValueChange={(value) => setForm({ ...form, role: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='user'>ผู้ใช้</SelectItem>
                  <SelectItem value='admin'>ผู้ดูแลระบบ</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant='outline' onClick={() => setDialogOpen(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleSubmit}>
              {editingUser ? 'บันทึก' : 'สร้าง'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}