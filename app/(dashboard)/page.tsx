import { auth } from '@/lib/auth/config'
import { redirect } from 'next/navigation'
import { db, jobs, jobExecutions } from '@/lib/db'
import { count, eq, desc } from 'drizzle-orm'

export default async function DashboardPage() {
  const session = await auth()

  if (!session) {
    redirect('/login')
  }

  const totalJobs = db.select({ count: count() }).from(jobs).get()
  const activeJobs = db.select({ count: count() }).from(jobs).where(eq(jobs.isActive, true)).get()
  const recentExecutions = db.select()
    .from(jobExecutions)
    .orderBy(desc(jobExecutions.startedAt))
    .limit(5)
    .all()

  const jobNames: Record<string, string> = {}
  for (const exec of recentExecutions) {
    if (!jobNames[exec.jobId]) {
      const job = db.select({ name: jobs.name }).from(jobs).where(eq(jobs.id, exec.jobId)).get()
      jobNames[exec.jobId] = job?.name || 'ไม่ทราบชื่อ'
    }
  }

  const stats = {
    totalJobs: totalJobs?.count ?? 0,
    activeJobs: activeJobs?.count ?? 0,
    runningJobs: recentExecutions.filter(e => e.status === 'running').length,
    failedToday: recentExecutions.filter(e => {
      if (e.status !== 'failed') return false
      const today = new Date().toDateString()
      return e.startedAt && new Date(e.startedAt).toDateString() === today
    }).length,
  }

  const user = session.user as { displayName: string; role: string }

  return (
    <div className='p-6 space-y-6'>
      <div>
        <h1 className='text-3xl font-bold'>Dashboard</h1>
        <p className='text-muted-foreground'>ยินดีต้อนรับ, {user.displayName}</p>
      </div>

      <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
        <div className='rounded-xl border bg-card p-6'>
          <div className='text-sm font-medium text-muted-foreground'>งานทั้งหมด</div>
          <div className='text-3xl font-bold'>{stats.totalJobs}</div>
        </div>
        <div className='rounded-xl border bg-card p-6'>
          <div className='text-sm font-medium text-muted-foreground'>กำลังทำงาน</div>
          <div className='text-3xl font-bold'>{stats.runningJobs}</div>
        </div>
        <div className='rounded-xl border bg-card p-6'>
          <div className='text-sm font-medium text-muted-foreground'>งานที่เปิดใช้งาน</div>
          <div className='text-3xl font-bold'>{stats.activeJobs}</div>
        </div>
        <div className='rounded-xl border bg-card p-6'>
          <div className='text-sm font-medium text-muted-foreground'>ล้มเหลววันนี้</div>
          <div className='text-3xl font-bold'>{stats.failedToday}</div>
        </div>
      </div>

      <div className='rounded-xl border bg-card'>
        <div className='p-6'>
          <h2 className='text-lg font-semibold mb-4'>การทำงานล่าสุด</h2>
          {recentExecutions.length === 0 ? (
            <p className='text-muted-foreground'>ยังไม่มีการทำงาน</p>
          ) : (
            <div className='space-y-3'>
              {recentExecutions.map((exec) => (
                <div key={exec.id} className='flex items-center justify-between border-b pb-3 last:border-0'>
                  <div>
                    <div className='font-medium'>{jobNames[exec.jobId]}</div>
                    <div className='text-sm text-muted-foreground'>
                      {new Date(exec.startedAt).toLocaleString('th-TH')}
                    </div>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs font-medium ${
                    exec.status === 'success' ? 'bg-green-100 text-green-800' :
                    exec.status === 'failed' ? 'bg-red-100 text-red-800' :
                    exec.status === 'running' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {exec.status === 'running' ? 'กำลังทำงาน' :
                     exec.status === 'success' ? 'สำเร็จ' :
                     exec.status === 'failed' ? 'ล้มเหลว' : exec.status}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
