'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Play, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface RunJobButtonProps {
  jobId: string
  jobName: string
}

export function RunJobButton({ jobId, jobName }: RunJobButtonProps) {
  const [running, setRunning] = useState(false)

  const handleRun = async () => {
    setRunning(true)
    try {
      const res = await fetch(`/api/jobs/${jobId}/run`, { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        toast.success(`เริ่มรัน "${jobName}" แล้ว`)
      } else {
        toast.error(data.error?.message || 'เกิดข้อผิดพลาด')
      }
    } catch {
      toast.error('เกิดข้อผิดพลาดในการรัน')
    } finally {
      setRunning(false)
    }
  }

  return (
    <Button size='sm' onClick={handleRun} disabled={running}>
      {running ? (
        <Loader2 className='h-4 w-4 mr-1 animate-spin' />
      ) : (
        <Play className='h-4 w-4 mr-1' />
      )}
      {running ? 'กำลังรัน...' : 'รันทันที'}
    </Button>
  )
}
