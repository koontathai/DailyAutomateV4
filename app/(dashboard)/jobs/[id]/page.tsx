'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Plus, Play, Calendar, Settings, ArrowLeft, Loader2, Clock } from 'lucide-react'
import { TaskList } from '@/components/tasks/task-list'
import { TaskForm } from '@/components/tasks/task-form'
import { getStatusColor, getStatusLabel } from '@/lib/utils/helpers'
import type { Job, Task, JobSchedule, JobExecution } from '@/lib/db/schema'

interface JobDetailPageProps {
  jobId: string
}

export default function JobDetailPage({ jobId }: JobDetailPageProps) {
  const router = useRouter()
  const [job, setJob] = useState<Job | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [schedules, setSchedules] = useState<JobSchedule[]>([])
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const [addTaskOpen, setAddTaskOpen] = useState(false)
  const [nextRuns, setNextRuns] = useState<Record<string, string[]>>({})

  const fetchData = useCallback(async () => {
    try {
      const [jobRes, tasksRes, schedulesRes] = await Promise.all([
        fetch(`/api/jobs/${jobId}`),
        fetch(`/api/jobs/${jobId}/tasks`),
        fetch(`/api/jobs/${jobId}/schedules`),
      ])

      const jobData = await jobRes.json()
      const tasksData = await tasksRes.json()
      const schedulesData = await schedulesRes.json()

      if (jobData.success) setJob(jobData.data)
      if (tasksData.success) setTasks(tasksData.data)
      if (schedulesData.success) {
        setSchedules(schedulesData.data)
        schedulesData.data.forEach((s: JobSchedule) => {
          if (s.enabled && s.type === 'cron') {
            fetch(`/api/jobs/${jobId}/schedules/${s.id}/next-runs`)
              .then((res) => res.json())
              .then((data) => {
                if (data.success) {
                  setNextRuns((prev) => ({ ...prev, [s.id]: data.data }))
                }
              })
          }
        })
      }
    } catch (error) {
      console.error('Error fetching job detail:', error)
    } finally {
      setLoading(false)
    }
  }, [jobId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleRunJob = async () => {
    setRunning(true)
    try {
      const res = await fetch(`/api/jobs/${jobId}/run`, { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        fetchData()
      }
    } catch (error) {
      console.error('Error running job:', error)
    } finally {
      setRunning(false)
    }
  }

  const handleCreateTask = async (data: any) => {
    try {
      const res = await fetch(`/api/jobs/${jobId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await res.json()
      if (result.success) {
        setAddTaskOpen(false)
        fetchData()
      }
    } catch (error) {
      console.error('Error creating task:', error)
    }
  }

  const formatScheduleDescription = (schedule: JobSchedule) => {
    if (schedule.type === 'cron') {
      return `Cron: ${schedule.expression}`
    }
    if (schedule.type === 'date') {
      return `วันที่: ${new Date(schedule.expression).toLocaleString('th-TH')}`
    }
    if (schedule.type === 'interval') {
      return `ทุก: ${schedule.expression}`
    }
    return schedule.expression
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!job) {
    return (
      <div className="p-6">
        <div className="text-center">
          <h2 className="text-xl font-semibold">ไม่พบงาน</h2>
          <Button asChild className="mt-4">
            <Link href="/jobs">กลับหน้ารายการ</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/jobs">
              <ArrowLeft className="h-4 w-4 mr-1" /> กลับ
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{job.name}</h1>
              <Badge variant={job.isActive ? 'default' : 'secondary'}>
                {job.isActive ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
              </Badge>
            </div>
            {job.description && (
              <p className="text-sm text-muted-foreground mt-1">{job.description}</p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleRunJob} disabled={running}>
            {running ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <Play className="h-4 w-4 mr-1" />
            )}
            {running ? 'กำลังรัน...' : 'รันทันที'}
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/jobs/${jobId}/settings`}>
              <Settings className="h-4 w-4 mr-1" /> ตั้งค่า
            </Link>
          </Button>
        </div>
      </div>

      <Tabs defaultValue="tasks">
        <TabsList>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="schedules">ตารางเวลา</TabsTrigger>
          <TabsTrigger value="executions">ประวัติการทำงาน</TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Tasks ({tasks.length})</h2>
            <Button onClick={() => setAddTaskOpen(true)}>
              <Plus className="h-4 w-4 mr-1" /> เพิ่ม Task
            </Button>
          </div>

          {tasks.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                ยังไม่มี Task กดปุ่ม "เพิ่ม Task" เพื่อเริ่ม
              </CardContent>
            </Card>
          ) : (
            <TaskList
              jobId={jobId}
              tasks={tasks}
              onTasksChange={fetchData}
            />
          )}
        </TabsContent>

        <TabsContent value="schedules" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">ตารางเวลา ({schedules.length})</h2>
            <Button asChild>
              <Link href={`/jobs/${jobId}/schedules`}>
                <Plus className="h-4 w-4 mr-1" /> เพิ่มตารางเวลา
              </Link>
            </Button>
          </div>

          {schedules.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                ยังไม่มีตารางเวลา
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {schedules.map((schedule) => (
                <Card key={schedule.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="font-medium">
                            {formatScheduleDescription(schedule)}
                          </p>
                          {nextRuns[schedule.id] && nextRuns[schedule.id].length > 0 && (
                            <p className="text-sm text-muted-foreground mt-1">
                              รันครั้งถัดไป: {new Date(nextRuns[schedule.id][0]).toLocaleString('th-TH')}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge variant={schedule.enabled ? 'default' : 'secondary'}>
                        {schedule.enabled ? 'เปิด' : 'ปิด'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="executions" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">ประวัติการทำงาน</h2>
            <Button asChild variant="outline">
              <Link href={`/jobs/${jobId}/executions`}>ดูทั้งหมด</Link>
            </Button>
          </div>
          <ExecutionsList jobId={jobId} />
        </TabsContent>
      </Tabs>

      <Dialog open={addTaskOpen} onOpenChange={setAddTaskOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>เพิ่ม Task ใหม่</DialogTitle>
          </DialogHeader>
          <TaskForm
            jobId={jobId}
            onSubmit={handleCreateTask}
            onCancel={() => setAddTaskOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ExecutionsList({ jobId }: { jobId: string }) {
  const [executions, setExecutions] = useState<JobExecution[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/jobs/${jobId}/executions`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setExecutions(data.data.slice(0, 5))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [jobId])

  if (loading) return <div className="text-center text-muted-foreground py-4">กำลังโหลด...</div>
  if (executions.length === 0) return <div className="text-center text-muted-foreground py-4">ยังไม่มีประวัติการทำงาน</div>

  return (
    <div className="space-y-2">
      {executions.map((execution) => (
        <Card key={execution.id}>
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm">
                  {new Date(execution.startedAt).toLocaleString('th-TH')}
                  <span className="text-muted-foreground ml-2">
                    ({execution.triggerType === 'manual' ? 'Manual' : 'Scheduled'})
                  </span>
                </p>
              </div>
              <Badge className={getStatusColor(execution.status)}>
                {getStatusLabel(execution.status)}
              </Badge>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
