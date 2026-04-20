import Link from 'next/link'
import { db, jobs, jobSchedules } from '@/lib/db'
import { eq, desc } from 'drizzle-orm'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { JobCard } from '@/components/jobs/job-card'

export default async function JobsPage() {
  const allJobs = db.select().from(jobs).orderBy(desc(jobs.createdAt)).all()

  const jobsWithSchedules = await Promise.all(
    allJobs.map(async (job) => {
      const schedules = db.select().from(jobSchedules).where(eq(jobSchedules.jobId, job.id)).all()
      return { ...job, schedules }
    })
  )

  return (
    <div className='p-6 space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-3xl font-bold'>งาน (Jobs)</h1>
          <p className='text-muted-foreground'>จัดการงานอัตโนมัติ</p>
        </div>
        <Button asChild>
          <Link href='/jobs/new'>
            <Plus className='h-4 w-4 mr-2' />
            สร้างงานใหม่
          </Link>
        </Button>
      </div>

      {jobsWithSchedules.length === 0 ? (
        <div className='rounded-lg border bg-card p-8 text-center'>
          <p className='text-muted-foreground mb-4'>ยังไม่มีงาน</p>
          <Button asChild>
            <Link href='/jobs/new'>สร้างงานแรก</Link>
          </Button>
        </div>
      ) : (
        <div className='grid gap-4'>
          {jobsWithSchedules.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  )
}
