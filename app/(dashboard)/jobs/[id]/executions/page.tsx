'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Loader2, Clock } from 'lucide-react'
import { getStatusColor, getStatusLabel } from '@/lib/utils/helpers'
import type { JobExecution } from '@/lib/db/schema'

interface ExecutionsPageProps {
  params: Promise<{ id: string }>
}

export default function ExecutionsPage({ params }: ExecutionsPageProps) {
  const [jobId, setJobId] = useState<string>('')
  const [executions, setExecutions] = useState<JobExecution[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    params.then((p) => {
      setJobId(p.id)
    })
  }, [params])

  const fetchData = useCallback(async () => {
    if (!jobId) return
    try {
      const res = await fetch(`/api/jobs/${jobId}/executions`)
      const data = await res.json()
      if (data.success) {
        setExecutions(data.data)
      }
    } catch (error) {
      console.error('Error fetching executions:', error)
    } finally {
      setLoading(false)
    }
  }, [jobId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const getDuration = (execution: JobExecution) => {
    if (!execution.finishedAt) return null
    const start = new Date(execution.startedAt).getTime()
    const end = new Date(execution.finishedAt).getTime()
    const ms = end - start
    if (ms < 1000) return `${ms}ms`
    const seconds = Math.floor(ms / 1000)
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}m ${remainingSeconds}s`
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
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/jobs/${jobId}`}>
            <ArrowLeft className="h-4 w-4 mr-1" /> กลับ
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">ประวัติการทำงาน</h1>
          <p className="text-muted-foreground">แสดง 50 รายการล่าสุด</p>
        </div>
      </div>

      {executions.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            ยังไม่มีประวัติการทำงาน
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {executions.map((execution) => (
            <Card key={execution.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="font-medium">
                        {new Date(execution.startedAt).toLocaleString('th-TH')}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Trigger: {execution.triggerType === 'manual' ? 'Manual' : 'Scheduled'}
                        {execution.finishedAt && ` • ใช้เวลา ${getDuration(execution)}`}
                      </p>
                    </div>
                  </div>
                  <Badge className={getStatusColor(execution.status)}>
                    {getStatusLabel(execution.status)}
                  </Badge>
                </div>
                {execution.errorMessage && (
                  <p className="text-sm text-red-600 mt-2">{execution.errorMessage}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
