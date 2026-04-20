import Link from 'next/link'
import { Play, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { RunJobButton } from './run-job-button'
import type { Job, JobSchedule } from '@/lib/db/schema'

interface JobCardProps {
  job: Job & { schedules?: JobSchedule[] }
}

export function JobCard({ job }: JobCardProps) {
  return (
    <div className='rounded-lg border bg-card p-6'>
      <div className='flex items-start justify-between'>
        <div className='space-y-1'>
          <div className='flex items-center gap-2'>
            <h3 className='text-lg font-semibold'>{job.name}</h3>
            <Badge variant={job.isActive ? 'default' : 'secondary'}>
              {job.isActive ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
            </Badge>
          </div>
          {job.description && (
            <p className='text-sm text-muted-foreground'>{job.description}</p>
          )}
        </div>
        <div className='flex gap-2'>
          <Button variant='outline' size='sm' asChild>
            <Link href={`/jobs/${job.id}`}>ดูรายละเอียด</Link>
          </Button>
          <RunJobButton jobId={job.id} jobName={job.name} />
        </div>
      </div>

      {job.schedules && job.schedules.length > 0 && (
        <div className='mt-4 pt-4 border-t'>
          <div className='flex items-center gap-2 text-sm text-muted-foreground'>
            <Calendar className='h-4 w-4' />
            <span>{job.schedules.length} ตารางเวลา</span>
          </div>
        </div>
      )}
    </div>
  )
}
