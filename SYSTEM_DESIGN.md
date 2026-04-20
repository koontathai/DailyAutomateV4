# DailyAutomate V4 — Job Scheduler System Design

> **TL;DR**: ระบบ Job Scheduler แบบ Self-Hosted สร้างด้วย Next.js 15 + TailwindCSS + SQLite รองรับ 5 ประเภท Task (จัดการ Folder, ดึงข้อมูล SQL Server → Excel, ส่งอีเมล, รัน Excel Macro, รัน Access Macro) พร้อม Drag-and-Drop เรียงลำดับ, ตั้งเวลาได้หลายรูปแบบ (Cron / วันที่เฉพาะ / Interval / Human-Readable), สั่งรันและเปิด-ปิด Job ผ่าน Telegram Bot, ระบบ Log แบบ Real-Time, แจ้งเตือนผ่าน Email/Telegram, Dark/Light Theme และระบบ Login/User Management

---

## 1. Executive Summary

### Problem Statement
องค์กรมีกระบวนการทำงานซ้ำๆ ที่ต้องทำเป็นประจำ เช่น ดึงข้อมูลจาก SQL Server มาสร้าง Excel, ส่งรายงานทางอีเมล, รัน Macro ใน Excel/Access และจัดการไฟล์/โฟลเดอร์ ปัจจุบันทำด้วยมือทำให้เกิดความผิดพลาดและเสียเวลา

### Proposed Solution
ระบบ **DailyAutomate V4** เป�น Web-based Job Scheduler ที่:
- จัดการ Job ที่ประกอบด้วยหลาย Task ต่อเนื่องกัน
- รองรับ 5 ประเภท Task หลัก
- ตั้งเวลาได้หลายรูปแบบ (Cron, วันที่เฉพาะ, Interval, Human-Readable)
- สั่งรัน Job ผ่าน Telegram Bot ได้ และสามารถเปิด-ปิดฟั้งชั้นนี้ได้
- มีตัวแปรวันที่/เวลาที่ใช้ได้ทั่วทั้งระบบ
- แจ้งเตือนผลการทำงานผ่าน Email และ Telegram
- บันทึก Log ทุกการกระทำแบบ Real-Time
- มีระบบ Authentication และ User Management
- รองรับ Dark/Light Theme

### Key Design Decisions
| Decision | Choice | Rationale |
|---|---|---|
| Framework | **Next.js 15 (App Router)** | Full-stack, SSR/SSG, API Routes ในตัว |
| CSS | **TailwindCSS 3.4+** | Utility-first, รองรับ Dark Mode class strategy |
| Theme | **next-themes 0.4.6** | Zero-flash, system preference, tabs sync |
| Database | **SQLite via better-sqlite3 12.x** | Zero-config, embedded, เหมาะกับ single-server |
| ORM | **Drizzle ORM** | Type-safe, lightweight, SQLite native support |
| Auth | **NextAuth.js 5 (Auth.js)** | Built-in credential provider, session management |
| Runtime | **Windows Server** | เนื่องจากต้องใช้ COM Automation กับ Excel/Access |

---

## 2. Requirements Analysis

### 2.1 Functional Requirements

| ID | Feature | Description |
|---|---|---|
| FR-01 | **Job Management** | สร้าง, แก้ไข, ลบ, คัดลอก Job |
| FR-02 | **Task Management** | สร้าง, แก้ไข, ลบ, คัดลอก Task ภายใน Job |
| FR-03 | **Task Ordering** | ลากเรียงลำดับ Task ด้วย Drag-and-Drop |
| FR-04 | **Task Duplication** | คัดลอก Task ออกเป็น Task ใหม่ |
| FR-05 | **Task Enable/Disable** | เปิด/ปิดการทำงานของแต่ละ Task |
| FR-06 | **Task Failure Policy** | กำหนดว่าถ้า Task ล้มเหลว → หยุด Job หรือทำต่อ |
| FR-07 | **Manual Run Job** | กดรัน Job ได้เองทันที |
| FR-08 | **Manual Run Task** | กดรัน Task เดี่ยวได้ |
| FR-09 | **Multi-Schedule** | ตั้งเวลารัน Job ได้หลายรูปแบบ: Cron, วันที่เฉพาะ, Interval, Human-Readable |
| FR-10 | **Notification** | แจ้งเตือนผ่าน Email / Telegram เมื่อ Job สำเร็จ/ล้มเหลว |
| FR-11 | **Task: Folder Mgmt** | สร้าง/ลบ โฟลเดอร์ |
| FR-12 | **Task: SQL → Excel** | ดึงข้อมูลจาก SQL Server บันทึกเป็น Excel |
| FR-13 | **Task: Send Email** | ส่ง Email พร้อมแนบไฟล์ |
| FR-14 | **Task: Excel Macro** | เปิด Excel แล้วรัน Macro/Function/Sub |
| FR-15 | **Task: Access Macro** | เปิด Access แล้วรัน Macro/Function/Sub |
| FR-16 | **Global Variables** | ตัวแปรวันที่/เวลาที่ใช้ได้ทั่วระบบ |
| FR-17 | **Real-Time Log** | แสดง Log ทุกการกระทำแบบ Real-Time |
| FR-18 | **Authentication** | ล็อกอินเข้าใช้งาน |
| FR-19 | **User Management** | จัดการผู้ใช้งาน (CRUD + Role) |
| FR-20 | **Dark/Light Theme** | สลับ Theme มืด/สว่าง |
| FR-21 | **Telegram Bot Commands** | สั่งรัน Job, ดูสถานะ, เปิด-ปิด Job ผ่าน Telegram Bot สั่งเปิด-ปิดได้ |
| FR-22 | **Schedule per Job** | Job หนึ่งมีได้หลาย Schedule แต่ละ Schedule เปิด/ปิดได้แยกอิสระ |

### 2.2 Non-Functional Requirements

| Category | Requirement | Target |
|---|---|---|
| **Performance** | Job execution latency | < 2 วินาที ก่อน Task แรกเริ่มทำงาน |
| **Availability** | Uptime | 99% (maintainable in business hours) |
| **Scalability** | Concurrent Jobs | สูงสุด 10 Jobs พร้อมกัน (single server) |
| **Security** | Authentication | bcrypt hashed password, JWT session |
| **Usability** | Browser support | Chrome, Edge (latest 2 versions) |
| **Logging** | Retention | 90 วัน (configurable) |

### 2.3 Constraints
- **ต้องรันบน Windows** เนื่องจาก Task ประเภท Excel/Access COM Automation
- **Single Server Deployment** — ไม่ต้อง Horizontal Scaling
- **SQLite** — ไม่ต้องตั้ง Database Server แยก
- **ใช้ Library ที่มีอยู่แล้ว ไม่เขียนเอง** ทุกฟังก์ชัน

### 2.4 Assumptions
- ผู้ใช้งาน 1–10 คน (Internal Team)
- MS Excel และ MS Access ติดตั้งอยู่บนเครื่อง Server
- SQL Server ที่ต้องดึงข้อมูลสามารถเข้าถึงได้ผ่าน Network
- Server มี Node.js 20+ ติดตั้ง

---

## 3. Capacity Estimation

> เนื่องจากเป็นระบบภายในองค์กร (Internal Tool) จำนวนผู้ใช้น้อย ตัวเลขจึงเป็น Conservative estimate

| Metric | Estimate |
|---|---|
| **DAU** | 5–10 คน |
| **Jobs ทั้งหมด** | ~100 Jobs |
| **Tasks ต่อ Job (เฉลี่ย)** | 5–15 Tasks |
| **Job Executions / วัน** | ~50–200 รอบ |
| **Log entries / วัน** | ~5,000–20,000 rows |
| **Database size (1 ปี)** | ~500 MB – 1 GB |
| **Concurrent Users** | 3–5 คน |
| **Peak Requests/sec** | ~10 req/s |

### Storage Breakdown
| Data | Size / entry | Volume / year | Total |
|---|---|---|---|
| Job definitions | ~2 KB | 100 jobs | 200 KB |
| Task definitions | ~1 KB | 1,500 tasks | 1.5 MB |
| Execution Log | ~0.5 KB | 7M entries | 350 MB |
| Activity Log | ~0.3 KB | 3M entries | 90 MB |
| Users | ~1 KB | 10 users | 10 KB |

---

## 4. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     CLIENT (Browser)                        │
│  ┌───────────┐ ┌───────────┐ ┌──────────┐ ┌─────────────┐  │
│  │  Job UI   │ │  Task UI  │ │  Log UI  │ │  Admin UI   │  │
│  │ (React)   │ │ (React)   │ │(Real-Time│ │(User Mgmt)  │  │
│  │ +DnD Kit  │ │           │ │  SSE)    │ │             │  │
│  └─────┬─────┘ └─────┬─────┘ └────┬─────┘ └──────┬──────┘  │
│        └──────────────┼────────────┼───────────────┘        │
│                       │ HTTP/SSE   │                        │
└───────────────────────┼────────────┼────────────────────────┘
                         │            │
┌───────────────────────┼────────────┼────────────────────────┐
│              NEXT.JS SERVER (App Router)                     │
│  ┌────────────────────┴────────────┴─────────────────────┐  │
│  │              API Routes (/api/*)                       │  │
│  │  ┌─────────┐ ┌────────┐ ┌────────┐ ┌──────────────┐  │  │
│  │  │ Job API │ │Task API│ │Log API │ │  Auth API    │  │  │
│  │  └────┬────┘ └───┬────┘ └───┬────┘ └──────┬───────┘  │  │
│  └───────┼──────────┼──────────┼──────────────┼──────────┘  │
│          │          │          │              │              │
│  ┌───────┴──────────┴──────────┴──────────────┴──────────┐  │
│  │                   SERVICE LAYER                        │  │
│  │  ┌──────────┐ ┌───────────┐ ┌────────────────────┐   │  │
│  │  │ Schedule │ │ Execution │ │ Notification        │   │  │
│  │  │ Engine   │ │ Engine    │ │ (Email + Telegram)  │   │  │
│  │  │(croner)  │ │           │ │(nodemailer+grammy)  │   │  │
│  │  └──────────┘ └─────┬─────┘ └────────────────────┘   │  │
│  │                     │                                  │  │
│  │  ┌──────────────┐                                     │  │
│  │  │ Telegram     │  ┌──────────────────────────────┐   │  │
│  │  │ Bot Cmd      │  │             TASK EXECUTORS    │   │  │
│  │  │ (grammy)     │  │ ┌─────────┐ ┌──────────┐     │   │  │
│  │  └──────────────┘  │ │ Folder  │ │SQL→Excel │ ... │   │  │
│  │  │ │ Manager │ │(mssql +  │ │  (nodemailer)    │  │   │  │
│  │  │ │ (fs)    │ │ exceljs) │ │                  │  │   │  │
│  │  │ ├─────────┤ ├──────────┤ ├─────────────────┤  │   │  │
│  │  │ │ Excel   │ │ Access   │ │ Variable        │  │   │  │
│  │  │ │ Macro   │ │ Macro    │ │ Resolver        │  │   │  │
│  │  │ │(win32ole│ │(win32ole │ │ (date/time)     │  │   │  │
│  │  │ │/script) │ │/script)  │ │                  │  │   │  │
│  │  │ └─────────┘ └──────────┘ └─────────────────┘  │   │  │
│  │  └────────────────────────────────────────────────┘   │  │
│  └───────────────────────────────────────────────────────┘  │
│                          │                                   │
│  ┌───────────────────────┴───────────────────────────────┐  │
│  │              DATA LAYER (Drizzle ORM)                  │  │
│  │         ┌──────────────────────────┐                   │  │
│  │         │   SQLite (better-sqlite3) │                   │  │
│  │         │   ./data/dailyautomate.db │                   │  │
│  │         └──────────────────────────┘                   │  │
│  └───────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
          │                              │
          ▼                              ▼
┌─────────────────┐           ┌──────────────────┐
│  SQL Server(s)  │           │ SMTP / Telegram   │
│  (Target DBs)   │           │  (Notification)   │
└─────────────────┘           └──────────────────┘
```

---

## 5. Technology Stack & Library Selection

> **หลักการ: ใช้ Library ที่มีอยู่แล้ว ไม่เขียนเอง**

### 5.1 Core Framework

| Layer | Library | Version | Weekly Downloads | Why |
|---|---|---|---|---|
| **Frontend Framework** | `next` | 15.x | 8M+ | Full-stack React framework, SSR/SSG, API routes |
| **CSS Framework** | `tailwindcss` | 3.4+ | 12M+ | Utility-first, dark mode class strategy |
| **Theme** | `next-themes` | 0.4.6 | 7.8M | Zero-flash, system preference, `useTheme` hook |
| **React** | `react` + `react-dom` | 19.x | — | UI library |

### 5.2 Database & ORM

| Concern | Library | Version | Why |
|---|---|---|---|
| **SQLite Engine** | `better-sqlite3` | 12.x | Fastest SQLite for Node.js, synchronous API, 5M+ downloads/week |
| **ORM** | `drizzle-orm` + `drizzle-kit` | latest | Type-safe, lightweight, native SQLite support, migration built-in |

### 5.3 Authentication

| Concern | Library | Version | Why |
|---|---|---|---|
| **Auth Framework** | `next-auth` (Auth.js v5) | 5.x | Built-in Credential Provider, session management, middleware protection |
| **Password Hashing** | `bcryptjs` | 2.x | Pure JS bcrypt (no native dependency) |

### 5.4 Task Execution Libraries

| Task Type | Library | Version | Why |
|---|---|---|---|
| **SQL Server Client** | `mssql` | 12.x | Tedious driver, connection pooling, 1.4M downloads/week |
| **Excel File Creation** | `exceljs` | 4.4.0 | Read/Write XLSX, 4M downloads/week, rich formatting |
| **Email Sending** | `nodemailer` | 8.x | Industry standard, 8.9M downloads/week, SMTP/OAuth2 |
| **Telegram Bot** | `grammy` | 1.41.x | Modern Telegram Bot framework, TypeScript native, 1.2M downloads/week, middleware system |
| **Folder Management** | `fs-extra` | 11.x | Enhanced fs module, mkdirs/remove/copy, 70M+ downloads/week |
| **Excel COM (Macro)** | `child_process` + VBScript | Built-in | Execute VBScript ที่เรียก COM Automation ผ่าน `cscript.exe` |
| **Access COM (Macro)** | `child_process` + VBScript | Built-in | Execute VBScript ที่เรียก Access COM Automation |

### 5.5 Scheduling

| Concern | Library | Version | Why |
|---|---|---|---|
| **Cron/Schedule Engine** | `croner` | 10.0.0 | Zero-dependency, TypeScript built-in, 4M downloads/week, รองรับ Cron + Date/ISO 8601 + seconds/year field + L/W/#/+ modifiers + timezone + pause/resume/stop |
| **Cron → Human-Readable** | `cronstrue` | 2.50.0 | แปลง Cron Expression เป็นข้อความภาษาคนอ่านได้ (multilingual) |

### 5.6 UI Components

| Concern | Library | Version | Why |
|---|---|---|---|
| **Drag & Drop** | `@dnd-kit/core` + `@dnd-kit/sortable` | 6.3.1 | Lightweight, accessible, React-native, 7.6M downloads/week |
| **Icons** | `lucide-react` | 0.469.0 | Beautiful icons, tree-shakeable |
| **Toast/Notification** | `sonner` | 1.7.0 | Lightweight beautiful toasts for React |
| **Forms** | `react-hook-form` + `zod` | 7.54.0 / 3.23.0 | Performant form validation |
| **Date Utility** | `dayjs` | 1.11.13 | Lightweight Moment alternative, plugin system |
| **UI Components** | `shadcn/ui` (via CLI) | latest | Copy-paste Radix-based components, TailwindCSS native (ไม่ใช่ npm package — ติดตั้งผ่าน `npx shadcn@latest init`) |
| **Tailwind utilities** | `tailwind-merge` + `clsx` + `class-variance-authority` | 2.6.0 / 2.1.0 / 0.7.1 | จำเป็นสำหรับ shadcn/ui components |

### 5.7 Real-Time & Communication

| Concern | Technology | Why |
|---|---|---|
| **Real-Time Logs** | **Server-Sent Events (SSE)** | ง่ายกว่า WebSocket, One-way stream, ใช้ HTTP standard |
| **Variable Parsing** | `dayjs` + custom template | `{{DATE:YYYY-MM-DD}}`, `{{TIME:HH:mm:ss}}` |

---

## 6. Detailed Component Design

### 6.1 Schedule Engine — Multi-Format Scheduling (croner)

> **Library: `croner` v10.x** — Zero dependencies, TypeScript, รองรับ Cron + Date + ISO 8601 + timezone + pause/resume/stop

#### รูปแบบ Schedule ที่รองรับ

| # | Schedule Type | Example | คำอธิบาย |
|---|---|---|---|
| 1 | **Cron Expression** | `0 8 * * 1-5` | ทุกวันจันทร์–ศุกร์ เวลา 08:00 |
| 2 | **Cron + Seconds** | `30 0 9 * * *` | ทุกวัน 09:00:30 (วินาทีที่ 30) |
| 3 | **Cron + Year** | `0 0 1 1 * 2027` | 1 ม.ค. 2027 เที่ยงคืน |
| 4 | **Specific Date (ISO 8601)** | `2026-12-25T09:00:00` | รันครั้งเดียวตามวันที่กำหนด |
| 5 | **Predefined Shortcuts** | `@daily`, `@weekly`, `@monthly`, `@hourly` | Cron nicknames มาตรฐาน |
| 6 | **Advanced Cron Modifiers** | `0 0 L * *` (last day of month) | รองรับ L (last), W (weekday), # (nth weekday) |
| 7 | **Interval** | เก็บเป็น ms ใน DB, แปลงเป็น cron | เช่น ทุก 5 นาที = `*/5 * * * *` |

#### Croner vs node-cron vs node-schedule — Library Comparison

| Feature | **croner 10.x** | node-cron 4.x | node-schedule 2.x |
|---|---|---|---|
| Weekly Downloads | **4M** | 2.3M | 3M |
| TypeScript Built-in | ✅ | ❌ | ❌ |
| Zero Dependencies | ✅ | ❌ | ❌ (3 deps) |
| Seconds field | ✅ | ✅ | ✅ |
| Year field | ✅ | ❌ | ❌ |
| L (last day) | ✅ | ❌ | ❌ |
| W (nearest weekday) | ✅ | ❌ | ❌ |
| # (nth weekday) | ✅ | ❌ | ✅ |
| Date-based (one-time) | ✅ | ❌ | ✅ |
| ISO 8601 trigger | ✅ | ❌ | ❌ |
| Timezone support | ✅ | ✅ | ✅ |
| Pause / Resume | ✅ | ❌ | ❌ |
| Over-run protection | ✅ | ❌ | ❌ |
| `nextRun()` / `nextRuns(n)` | ✅ | ❌ | ✅ |
| Last published | **ล่าสุด** | 6 เดือน | **3 ปี** |

**สรุป: เลือก `croner`** เพราะ feature ครบ, zero dependency, TypeScript native, actively maintained

#### Architecture

```
┌──────────────────────────────────────────────────────────┐
│                   Schedule Engine (croner)                   │
│  ┌────────────────────────────────────────────────────┐  │
│  │          Croner Instance Pool (Map<scheduleId, Cron>)     │  │
│  │                                                          │  │
│  │  Job "Daily Report"                                      │  │
│  │    ├─ Schedule 1: cron    "0 8 * * 1-5"    ✅ active      │  │
│  │    └─ Schedule 2: date    "2026-12-31T23:59" ✅ active    │  │
│  │  Job "Hourly Sync"                                       │  │
│  │    └─ Schedule 1: cron    "@hourly"         ✅ active      │  │
│  │  Job "Month-End Close"                                   │  │
│  │    └─ Schedule 1: cron    "0 0 L * *"       ✅ active      │  │
│  └────────────────────────────────────────────────────┘  │
│                          │                                    │
│                          ▼                                    │
│  ┌────────────────────────────────────────────────────┐  │
│  │     Execution Engine (when any schedule triggers)        │  │
│  │  1. Resolve Global Variables                             │  │
│  │  2. For each Task (ordered, enabled only)                │  │
│  │     a. Execute Task                                      │  │
│  │     b. Log result (DB + SSE)                             │  │
│  │     c. If fail → check onFailure policy                  │  │
│  │  3. Send Notification (Email / Telegram)                  │  │
│  └────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

**Schedule Configuration Pseudocode:**

```typescript
import { Cron } from 'croner';
import cronstrue from 'cronstrue';

// Map เก็บ Cron instances ทั้งหมด (key = schedule.id)
const schedulerPool = new Map<string, Cron>();

interface JobSchedule {
  id: string;
  jobId: string;
  type: 'cron' | 'date' | 'interval';
  expression: string;      // cron: "0 8 * * 1-5" | date: ISO 8601 | interval: ms as string
  timezone?: string;       // e.g., "Asia/Bangkok"
  enabled: boolean;
}

function registerSchedule(schedule: JobSchedule) {
  // ลบ schedule เก่าถ้ามี
  const existing = schedulerPool.get(schedule.id);
  if (existing) existing.stop();

  if (!schedule.enabled) return;

  let pattern: string | Date;
  let options: Record<string, any> = {};

  switch (schedule.type) {
    case 'cron':
      pattern = schedule.expression;  // e.g., "0 8 * * 1-5", "@daily", "0 0 L * *"
      break;
    case 'date':
      pattern = schedule.expression;  // ISO 8601: "2026-12-25T09:00:00"
      break;
    case 'interval':
      // แปลง interval ms เป็น cron (e.g., 300000ms = 5min = "*/5 * * * *")
      pattern = intervalToCron(parseInt(schedule.expression));
      break;
  }

  if (schedule.timezone) {
    options.timezone = schedule.timezone;
  }

  const job = new Cron(pattern, options, async () => {
    await executeJob(schedule.jobId, 'scheduled');
  });

  schedulerPool.set(schedule.id, job);

  // Log เวลาที่จะรันครั้งถัดไป
  const nextRun = job.nextRun();
  log('info', `Schedule registered: ${schedule.expression} → next run: ${nextRun}`);
}

// แสดง human-readable description ใน UI
function getScheduleDescription(expression: string): string {
  try {
    return cronstrue.toString(expression, { locale: 'th' });
  } catch {
    return expression;
  }
}

// แสดง next N runs
function getNextRuns(scheduleId: string, count = 5): Date[] {
  const cronJob = schedulerPool.get(scheduleId);
  return cronJob ? cronJob.nextRuns(count) : [];
}

// Pause / Resume schedule แยกอิสระจาก Job
function pauseSchedule(scheduleId: string) {
  schedulerPool.get(scheduleId)?.pause();
}

function resumeSchedule(scheduleId: string) {
  schedulerPool.get(scheduleId)?.resume();
}
```

**Startup Flow:**
1. Server เริ่ม → โหลด Jobs + Schedules ทั้งหมดจาก SQLite
2. สำหรับแต่ละ Schedule ที่ enabled → สร้าง `Cron` instance ด้วย `croner`
3. เมื่อ Schedule trigger → Execution Engine เริ่มทำงาน

**Manual Run Flow:**
1. User กด "Run" (หรือสั่งผ่าน Telegram /run) → POST `/api/jobs/{id}/run`
2. API สร้าง Execution record → เรียก Execution Engine
3. Engine ทำงานแบบ Async → ส่ง Event ผ่าน SSE

### 6.2 Execution Engine

```typescript
// Pseudocode
async function executeJob(jobId: string) {
  const job = await getJobWithTasks(jobId);
  const execution = await createExecution(jobId);
  const variables = resolveGlobalVariables();

  for (const task of job.tasks.filter(t => t.enabled).sort(t => t.order)) {
    const taskLog = await createTaskLog(execution.id, task.id);

    try {
      const config = resolveVariables(task.config, variables);
      const result = await executeTask(task.type, config);
      await updateTaskLog(taskLog.id, 'success', result);
    } catch (error) {
      await updateTaskLog(taskLog.id, 'failed', error.message);

      if (task.onFailure === 'stop_job') {
        await updateExecution(execution.id, 'failed');
        await sendNotification(job, execution, 'failed');
        return;
      }
      // onFailure === 'continue' → ทำ Task ถัดไป
    }
  }

  await updateExecution(execution.id, 'success');
  await sendNotification(job, execution, 'success');
}
```

### 6.3 Task Executors

#### Task Type 1: Folder Management
```typescript
// Library: fs-extra
import fs from 'fs-extra';

async function executeFolderTask(config: FolderConfig) {
  const resolvedPath = resolveVariables(config.path); // e.g. "D:/Reports/{{DATE:YYYY-MM-DD}}"

  if (config.action === 'create') {
    await fs.ensureDir(resolvedPath);
  } else if (config.action === 'delete') {
    await fs.remove(resolvedPath);
  }
}
```

#### Task Type 2: SQL Server → Excel
```typescript
// Libraries: mssql + exceljs
import sql from 'mssql';
import ExcelJS from 'exceljs';

async function executeSqlToExcelTask(config: SqlToExcelConfig) {
  // 1. Connect to SQL Server
  const pool = await sql.connect({
    server: config.server,
    database: config.database,
    user: config.user,
    password: config.password,
    options: { encrypt: config.encrypt, trustServerCertificate: config.trustCert }
  });

  // 2. Execute query
  const result = await pool.request().query(config.query);

  // 3. Create Excel workbook
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(config.sheetName || 'Data');

  // Add headers
  if (result.recordset.length > 0) {
    worksheet.columns = Object.keys(result.recordset[0]).map(key => ({
      header: key, key, width: 15
    }));
    result.recordset.forEach(row => worksheet.addRow(row));
  }

  // 4. Save to file
  const filePath = resolveVariables(config.outputPath);
  await workbook.xlsx.writeFile(filePath);
  await pool.close();
}
```

#### Task Type 3: Send Email
```typescript
// Library: nodemailer
import nodemailer from 'nodemailer';

async function executeEmailTask(config: EmailConfig) {
  const transporter = nodemailer.createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.smtpSecure,
    auth: { user: config.smtpUser, pass: config.smtpPass }
  });

  await transporter.sendMail({
    from: config.from,
    to: resolveVariables(config.to),
    subject: resolveVariables(config.subject),
    html: resolveVariables(config.body),
    attachments: config.attachments.map(a => ({
      path: resolveVariables(a.path)
    }))
  });
}
```

#### Task Type 4: Run Excel Macro
```typescript
// Strategy: Generate VBScript → execute via cscript.exe
import { execFile } from 'child_process';
import fs from 'fs-extra';
import path from 'path';

async function executeExcelMacroTask(config: ExcelMacroConfig) {
  const resolvedFile = resolveVariables(config.excelFilePath);
  const macroName = config.macroName; // e.g., "Module1.MyMacro"

  // Generate temporary VBScript
  const vbsContent = `
    Dim xlApp, xlBook
    Set xlApp = CreateObject("Excel.Application")
    xlApp.Visible = False
    xlApp.DisplayAlerts = False
    Set xlBook = xlApp.Workbooks.Open("${resolvedFile.replace(/\\/g, '\\\\')}")
    xlApp.Run "${macroName}"
    xlBook.Save
    xlBook.Close False
    xlApp.Quit
    Set xlBook = Nothing
    Set xlApp = Nothing
  `;

  const vbsPath = path.join(os.tmpdir(), `da_excel_${Date.now()}.vbs`);
  await fs.writeFile(vbsPath, vbsContent);

  return new Promise((resolve, reject) => {
    execFile('cscript.exe', ['//NoLogo', vbsPath], { timeout: config.timeout || 300000 },
      (error, stdout, stderr) => {
        fs.unlink(vbsPath).catch(() => {});
        if (error) reject(new Error(`Excel Macro failed: ${stderr || error.message}`));
        else resolve(stdout);
      }
    );
  });
}
```

#### Task Type 5: Run Access Macro
```typescript
// Strategy: same as Excel - VBScript via cscript.exe
async function executeAccessMacroTask(config: AccessMacroConfig) {
  const resolvedFile = resolveVariables(config.accessFilePath);

  const vbsContent = `
    Dim accessApp
    Set accessApp = CreateObject("Access.Application")
    accessApp.Visible = False
    accessApp.OpenCurrentDatabase "${resolvedFile.replace(/\\/g, '\\\\')}"
    accessApp.Run "${config.macroName}"
    accessApp.CloseCurrentDatabase
    accessApp.Quit
    Set accessApp = Nothing
  `;

  const vbsPath = path.join(os.tmpdir(), `da_access_${Date.now()}.vbs`);
  await fs.writeFile(vbsPath, vbsContent);

  return new Promise((resolve, reject) => {
    execFile('cscript.exe', ['//NoLogo', vbsPath], { timeout: config.timeout || 300000 },
      (error, stdout, stderr) => {
        fs.unlink(vbsPath).catch(() => {});
        if (error) reject(new Error(`Access Macro failed: ${stderr || error.message}`));
        else resolve(stdout);
      }
    );
  });
}
```

### 6.4 Variable System

**Global Date/Time Variables** ที่ใช้ได้ทั่วทั้งระบบ:

| Variable Pattern | Example Input | Resolved Value |
|---|---|---|
| `{{DATE:YYYY-MM-DD}}` | — | `2026-03-03` |
| `{{DATE:DD/MM/YYYY}}` | — | `03/03/2026` |
| `{{TIME:HH:mm:ss}}` | — | `14:30:00` |
| `{{DATETIME:YYYY-MM-DD_HH-mm}}` | — | `2026-03-03_14-30` |
| `{{DATE-1D:YYYY-MM-DD}}` | — | `2026-03-02` (yesterday) |
| `{{DATE+1D:YYYY-MM-DD}}` | — | `2026-03-04` (tomorrow) |
| `{{DATE-1M:YYYY-MM}}` | — | `2026-02` (last month) |
| `{{DATE:ddd}}` | — | `Tue` (day name) |
| `{{CUSTOM:varName}}` | User-defined | User-defined value |

```typescript
// Library: dayjs
import dayjs from 'dayjs';

function resolveVariables(template: string, customVars?: Record<string, string>): string {
  // Resolve date/time variables
  return template.replace(/\{\{(DATE|TIME|DATETIME)([+-]\d+[DMYHms])?:(.+?)\}\}/g,
    (match, type, offset, format) => {
      let d = dayjs();
      if (offset) {
        const amount = parseInt(offset);
        const unit = offset.slice(-1).toLowerCase();
        d = amount > 0 ? d.add(amount, unit) : d.subtract(Math.abs(amount), unit);
      }
      return d.format(format);
    }
  ).replace(/\{\{CUSTOM:(.+?)\}\}/g, (match, varName) => {
    return customVars?.[varName] || match;
  });
}
```

### 6.5 Notification System

```typescript
// Email notification (nodemailer)
async function sendEmailNotification(job: Job, execution: Execution, status: string) {
  if (!job.notifyEmail) return;
  const transporter = nodemailer.createTransport(job.emailConfig);
  await transporter.sendMail({
    to: job.notifyEmailRecipients,
    subject: `[DailyAutomate] Job "${job.name}" - ${status}`,
    html: buildNotificationHtml(job, execution, status)
  });
}

// Telegram notification (grammy)
import { Bot } from 'grammy';

async function sendTelegramNotification(job: Job, execution: Execution, status: string) {
  if (!job.notifyTelegram) return;
  const bot = new Bot(getGlobalTelegramBotToken());
  const icon = status === 'success' ? '✅' : '❌';
  await bot.api.sendMessage(
    job.telegramChatId,
    `${icon} *Job "${job.name}" — ${status}*\n` +
    `Time: ${execution.finishedAt}\n` +
    `Tasks: ${execution.tasksCompleted}/${execution.tasksTotal}`,
    { parse_mode: 'Markdown' }
  );
}
```

### 6.6 Telegram Bot Command System (grammy)

> **Library: `grammy` v1.41.x** — Modern Telegram Bot framework, TypeScript native, 1.2M downloads/week, middleware & plugin system

#### grammy vs node-telegram-bot-api — Library Comparison

| Feature | **grammy 1.41.x** | node-telegram-bot-api 0.67.x |
|---|---|---|
| Weekly Downloads | **1.2M** | 160K |
| TypeScript Native | ✅ | ❌ (needs @types) |
| Middleware System | ✅ (Express-style) | ❌ |
| Plugin Ecosystem | ✅ (menu, conversations, etc.) | ❌ |
| Command Handler | ✅ `bot.command('run', ...)` | Regex only |
| Error Handling | ✅ `bot.catch()` | Manual |
| Inline Keyboard | ✅ Built-in | ✅ Manual construct |
| Last Published | **ล่าสุด** | 3 เดือน |

**สรุป: เลือก `grammy`** เพราะ TypeScript native, middleware system, command handling ดีกว่า, actively maintained

#### Architecture

```
┌──────────────────────────────────────────────────────────┐
│                   Telegram Bot (grammy)                    │
│                                                            │
│  ┌────────────────────────────────────────────────────┐   │
│  │ Long Polling ← Telegram API                         │   │
│  └───────────────────────┬────────────────────────────┘   │
│                          │                                 │
│  ┌───────────────────────▼────────────────────────────┐   │
│  │              Middleware Chain                        │   │
│  │  1. Auth Middleware (check allowed chatId/userId)   │   │
│  │  2. Command Router                                  │   │
│  └───────────────────────┬────────────────────────────┘   │
│                          │                                 │
│  ┌───────────────────────▼────────────────────────────┐   │
│  │  /help     → แสดง command ทั้งหมด                    │   │
│  │  /jobs     → แสดงรายชื่อ Job ทั้งหมด                  │   │
│  │  /run X    → สั่งรัน Job X                              │   │
│  │  /status   → แสดง Job ที่กำลังรันอยู่                    │   │
│  │  /enable X → เปิดใช้งาน Job X                          │   │
│  │  /disable X→ ปิดใช้งาน Job X                           │   │
│  │  /last X   → แสดงผลลัพธ์ล่าสุดของ Job X               │   │
│  └────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
```

#### Bot Commands

| Command | Arguments | Description | Response |
|---|---|---|---|
| `/help` | — | แสดง command ทั้งหมด | รายการ command + คำอธิบาย |
| `/jobs` | — | แสดงรายชื่อ Job ทั้งหมด | รายชื่อ Job + สถานะ (active/inactive) |
| `/run` | `<job_name or id>` | สั่งรัน Job ทันที | ✅ "Job started" หรือ ❌ error |
| `/status` | — | แสดง Job ที่กำลังรันอยู่ | รายการ running jobs + progress |
| `/enable` | `<job_name or id>` | เปิดใช้งาน Job | ✅ "Job enabled" |
| `/disable` | `<job_name or id>` | ปิดใช้งาน Job | ✅ "Job disabled" |
| `/last` | `<job_name or id>` | ผลลัพธ์ล่าสุดของ Job | สรุป: สถานะ, เวลา, จำนวน task |

#### Implementation

```typescript
import { Bot, Context } from 'grammy';

// Singleton Bot instance
let telegramBot: Bot | null = null;

function initTelegramBot(token: string, allowedChatIds: string[]) {
  telegramBot = new Bot(token);

  // Middleware: Authorization — ตรวจสอบว่า chat ID ได้รับอนุญาต
  telegramBot.use(async (ctx, next) => {
    const chatId = ctx.chat?.id?.toString();
    if (!chatId || !allowedChatIds.includes(chatId)) {
      await ctx.reply('⛔ Unauthorized. Your Chat ID is not allowed.');
      return;
    }
    await next();
  });

  // /help
  telegramBot.command('help', async (ctx) => {
    await ctx.reply(
      `🤖 *DailyAutomate Bot Commands*\n\n` +
      `/jobs — รายชื่อ Job ทั้งหมด\n` +
      `/run <name> — สั่งรัน Job\n` +
      `/status — Job ที่กำลังรันอยู่\n` +
      `/enable <name> — เปิดใช้งาน Job\n` +
      `/disable <name> — ปิดใช้งาน Job\n` +
      `/last <name> — ผลลัพธ์ล่าสุดของ Job`,
      { parse_mode: 'Markdown' }
    );
  });

  // /jobs — List all jobs
  telegramBot.command('jobs', async (ctx) => {
    const jobs = await getAllJobs();
    const lines = jobs.map(j =>
      `${j.is_active ? '🟢' : '🔴'} *${j.name}* — ${j.is_active ? 'Active' : 'Inactive'}`
    );
    await ctx.reply(lines.join('\n') || 'No jobs found.', { parse_mode: 'Markdown' });
  });

  // /run <job_name> — Run a job immediately
  telegramBot.command('run', async (ctx) => {
    const jobName = ctx.match?.trim();
    if (!jobName) {
      await ctx.reply('Usage: /run <job_name>');
      return;
    }
    const job = await findJobByName(jobName);
    if (!job) {
      await ctx.reply(`❌ Job "${jobName}" not found.`);
      return;
    }
    await ctx.reply(`▶️ Starting job "${job.name}"...`);
    executeJob(job.id, 'telegram');  // fire-and-forget
  });

  // /enable <job_name>
  telegramBot.command('enable', async (ctx) => {
    const jobName = ctx.match?.trim();
    const job = await findJobByName(jobName || '');
    if (!job) { await ctx.reply(`❌ Job not found.`); return; }
    await setJobActive(job.id, true);
    await ctx.reply(`✅ Job "${job.name}" enabled.`);
  });

  // /disable <job_name>
  telegramBot.command('disable', async (ctx) => {
    const jobName = ctx.match?.trim();
    const job = await findJobByName(jobName || '');
    if (!job) { await ctx.reply(`❌ Job not found.`); return; }
    await setJobActive(job.id, false);
    await ctx.reply(`🔴 Job "${job.name}" disabled.`);
  });

  // /status — Show running jobs
  telegramBot.command('status', async (ctx) => {
    const running = await getRunningExecutions();
    if (running.length === 0) {
      await ctx.reply('💤 No jobs currently running.');
      return;
    }
    const lines = running.map(e =>
      `🔄 *${e.jobName}* — started ${e.startedAt}`
    );
    await ctx.reply(lines.join('\n'), { parse_mode: 'Markdown' });
  });

  // /last <job_name> — Last execution result
  telegramBot.command('last', async (ctx) => {
    const jobName = ctx.match?.trim();
    const job = await findJobByName(jobName || '');
    if (!job) { await ctx.reply(`❌ Job not found.`); return; }
    const lastExec = await getLastExecution(job.id);
    if (!lastExec) { await ctx.reply('No execution history.'); return; }
    const icon = lastExec.status === 'success' ? '✅' : '❌';
    await ctx.reply(
      `${icon} *${job.name}* — ${lastExec.status}\n` +
      `Started: ${lastExec.startedAt}\n` +
      `Finished: ${lastExec.finishedAt || 'N/A'}`,
      { parse_mode: 'Markdown' }
    );
  });

  // Error handling
  telegramBot.catch((err) => {
    log('error', `Telegram Bot error: ${err.message}`);
  });

  // Start polling (non-blocking)
  telegramBot.start();
  log('info', 'Telegram Bot started (long polling)');
}

// Global toggle — สั่งเปิด-ปิดได้จาก Admin UI
function stopTelegramBot() {
  telegramBot?.stop();
  telegramBot = null;
  log('info', 'Telegram Bot stopped');
}
```

#### Security: Authorization Model
- **Allowed Chat IDs**: เฉพาะ Chat ID ที่กำหนดใน System Settings เท่านั้นถึงจะใช้ Bot ได้
- **Global Enable/Disable**: Admin สามารถเปิด-ปิด Bot ทั้งระบบได้จาก Settings UI
- **Audit Log**: ทุก command ที่เข้ามาจะบันทึกลง Activity Log

### 6.6 Real-Time Log System (SSE)

```
Browser ──── GET /api/logs/stream?jobId=xxx ────► Next.js API Route
   ▲                                                    │
   │  Server-Sent Events                                │
   │  data: {"level":"info","message":"..."}            │
   └────────────────────────────────────────────────────┘
```

```typescript
// API Route: /api/logs/stream/route.ts
import { logEmitter } from '@/lib/log-emitter';

export async function GET(request: Request) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const handler = (log: LogEntry) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(log)}\n\n`)
        );
      };
      logEmitter.on('log', handler);
      request.signal.addEventListener('abort', () => {
        logEmitter.off('log', handler);
        controller.close();
      });
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    }
  });
}

// Log Emitter (EventEmitter singleton)
import { EventEmitter } from 'events';
export const logEmitter = new EventEmitter();
logEmitter.setMaxListeners(50);

// Usage in task execution
function log(level: string, message: string, meta?: object) {
  const entry = { timestamp: new Date().toISOString(), level, message, ...meta };
  // Save to DB
  db.insert(logs).values(entry);
  // Emit for SSE
  logEmitter.emit('log', entry);
}
```

---

## 7. Data Design

### 7.1 Database Schema (SQLite via Drizzle ORM)

```sql
-- Users
CREATE TABLE users (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  username    TEXT NOT NULL UNIQUE,
  password    TEXT NOT NULL,  -- bcrypt hash
  display_name TEXT NOT NULL,
  role        TEXT NOT NULL DEFAULT 'user',  -- 'admin' | 'user'
  is_active   INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Jobs
CREATE TABLE jobs (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name        TEXT NOT NULL,
  description TEXT,
  is_active   INTEGER NOT NULL DEFAULT 1,
  -- Notification Settings
  notify_email          INTEGER NOT NULL DEFAULT 0,
  notify_email_config   TEXT,    -- JSON: {host, port, secure, user, pass}
  notify_email_recipients TEXT,  -- comma-separated
  notify_on_success     INTEGER NOT NULL DEFAULT 0,
  notify_on_failure     INTEGER NOT NULL DEFAULT 1,
  notify_telegram       INTEGER NOT NULL DEFAULT 0,
  telegram_chat_id      TEXT,    -- ใช้ global bot token จาก system_settings
  -- Metadata
  created_by  TEXT REFERENCES users(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Job Schedules (หลาย Schedule ต่อ Job)
CREATE TABLE job_schedules (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  job_id      TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,  -- 'cron' | 'date' | 'interval'
  expression  TEXT NOT NULL,  -- cron: "0 8 * * 1-5" | date: ISO 8601 | interval: ms
  timezone    TEXT,           -- e.g., "Asia/Bangkok" (null = system default)
  description TEXT,           -- user-defined label, e.g., "ทุกวันจันทร์-ศุกร์ 8 โมง"
  enabled     INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_schedules_job_id ON job_schedules(job_id);

-- Tasks
CREATE TABLE tasks (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  job_id      TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT,
  type        TEXT NOT NULL,  -- 'folder_mgmt' | 'sql_to_excel' | 'send_email' | 'excel_macro' | 'access_macro'
  config      TEXT NOT NULL,  -- JSON: type-specific configuration
  "order"     INTEGER NOT NULL DEFAULT 0,
  enabled     INTEGER NOT NULL DEFAULT 1,
  on_failure  TEXT NOT NULL DEFAULT 'stop_job',  -- 'stop_job' | 'continue'
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_tasks_job_id ON tasks(job_id);
CREATE INDEX idx_tasks_order ON tasks(job_id, "order");

-- Job Executions
CREATE TABLE job_executions (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  job_id      TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  status      TEXT NOT NULL DEFAULT 'running',  -- 'running' | 'success' | 'failed' | 'cancelled'
  trigger_type TEXT NOT NULL DEFAULT 'manual',  -- 'manual' | 'scheduled' | 'telegram'
  triggered_by TEXT REFERENCES users(id),       -- null if triggered by schedule or telegram
  started_at  TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at TEXT,
  error_message TEXT
);
CREATE INDEX idx_executions_job_id ON job_executions(job_id);
CREATE INDEX idx_executions_started ON job_executions(started_at);

-- Task Execution Logs
CREATE TABLE task_execution_logs (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  execution_id  TEXT NOT NULL REFERENCES job_executions(id) ON DELETE CASCADE,
  task_id       TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  status        TEXT NOT NULL DEFAULT 'running',  -- 'running' | 'success' | 'failed' | 'skipped'
  started_at    TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at   TEXT,
  output        TEXT,  -- stdout / result message
  error_message TEXT
);
CREATE INDEX idx_task_logs_execution ON task_execution_logs(execution_id);

-- Activity Logs (ทุกการกระทำ)
CREATE TABLE activity_logs (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  timestamp   TEXT NOT NULL DEFAULT (datetime('now')),
  level       TEXT NOT NULL DEFAULT 'info',  -- 'debug' | 'info' | 'warn' | 'error'
  category    TEXT NOT NULL,  -- 'job' | 'task' | 'auth' | 'system' | 'execution'
  message     TEXT NOT NULL,
  user_id     TEXT REFERENCES users(id),
  job_id      TEXT,
  task_id     TEXT,
  execution_id TEXT,
  meta        TEXT  -- JSON: additional data
);
CREATE INDEX idx_activity_logs_timestamp ON activity_logs(timestamp);
CREATE INDEX idx_activity_logs_category ON activity_logs(category);
CREATE INDEX idx_activity_logs_job ON activity_logs(job_id);

-- Global Variables
CREATE TABLE global_variables (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name        TEXT NOT NULL UNIQUE,
  value       TEXT NOT NULL,
  description TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- System Settings (Telegram Bot, default timezone, etc.)
CREATE TABLE system_settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  description TEXT,
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Default system settings (seeded on init)
-- key: telegram_bot_enabled       | value: "false"
-- key: telegram_bot_token         | value: "" (encrypted)
-- key: telegram_allowed_chat_ids  | value: "[]" (JSON array)
-- key: default_timezone           | value: "Asia/Bangkok"
```

### 7.2 Task Config JSON Schemas

```typescript
// Type 1: Folder Management
interface FolderConfig {
  action: 'create' | 'delete';
  path: string;  // supports variables: "D:/Reports/{{DATE:YYYY-MM-DD}}"
}

// Type 2: SQL Server → Excel
interface SqlToExcelConfig {
  server: string;
  port?: number;
  database: string;
  user: string;
  password: string;
  encrypt: boolean;
  trustCert: boolean;
  query: string;  // supports variables
  outputPath: string;  // supports variables
  sheetName?: string;
}

// Type 3: Send Email
interface SendEmailConfig {
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  from: string;
  to: string;  // supports variables
  cc?: string;
  bcc?: string;
  subject: string;  // supports variables
  body: string;  // HTML, supports variables
  attachments: Array<{ path: string }>;  // supports variables
}

// Type 4: Run Excel Macro
interface ExcelMacroConfig {
  excelFilePath: string;  // supports variables
  macroName: string;  // e.g., "Module1.MyMacro"
  timeout?: number;  // ms, default 300000 (5min)
}

// Type 5: Run Access Macro
interface AccessMacroConfig {
  accessFilePath: string;  // supports variables
  macroName: string;
  timeout?: number;
}
```

### 7.3 Caching Strategy
- **ไม่ต้องใช้ Redis/Memcached** — SQLite อ่านข้อมูลเร็วมากอยู่แล้ว (synchronous, in-process)
- **In-Memory Cache** สำหรับ Job definitions → ใช้ simple Map cache ที่ refresh เมื่อมีการเปลี่ยนแปลง
- **WAL Mode** เปิดเพื่อ concurrent read/write performance

```typescript
// better-sqlite3 WAL mode
db.pragma('journal_mode = WAL');
db.pragma('busy_timeout = 5000');
```

---

## 8. API Design

### 8.1 REST API Endpoints

> ทุก API ต้องผ่าน Authentication ยกเว้น `/api/auth/*`

#### Authentication
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signin` | Login |
| POST | `/api/auth/signout` | Logout |
| GET | `/api/auth/session` | Get current session |

#### Jobs
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/jobs` | List all jobs |
| POST | `/api/jobs` | Create job |
| GET | `/api/jobs/:id` | Get job detail (with schedules) |
| PUT | `/api/jobs/:id` | Update job |
| DELETE | `/api/jobs/:id` | Delete job |
| POST | `/api/jobs/:id/run` | Manual run job |
| POST | `/api/jobs/:id/duplicate` | Duplicate job |

#### Job Schedules (Multi-Schedule)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/jobs/:jobId/schedules` | List schedules for job |
| POST | `/api/jobs/:jobId/schedules` | Create schedule (cron/date/interval) |
| PUT | `/api/jobs/:jobId/schedules/:id` | Update schedule |
| DELETE | `/api/jobs/:jobId/schedules/:id` | Delete schedule |
| PATCH | `/api/jobs/:jobId/schedules/:id/toggle` | Toggle enable/disable schedule |
| GET | `/api/jobs/:jobId/schedules/:id/next-runs` | Get next N scheduled run times |

#### Tasks
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/jobs/:jobId/tasks` | List tasks for job |
| POST | `/api/jobs/:jobId/tasks` | Create task |
| GET | `/api/jobs/:jobId/tasks/:id` | Get task detail |
| PUT | `/api/jobs/:jobId/tasks/:id` | Update task |
| DELETE | `/api/jobs/:jobId/tasks/:id` | Delete task |
| PUT | `/api/jobs/:jobId/tasks/reorder` | Reorder tasks (batch) |
| POST | `/api/jobs/:jobId/tasks/:id/run` | Manual run single task |
| POST | `/api/jobs/:jobId/tasks/:id/duplicate` | Duplicate task |
| PATCH | `/api/jobs/:jobId/tasks/:id/toggle` | Toggle enable/disable |

#### Executions & Logs
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/jobs/:jobId/executions` | List executions for job |
| GET | `/api/executions/:id` | Get execution detail + task logs |
| GET | `/api/logs` | Get activity logs (paginated, filterable) |
| GET | `/api/logs/stream` | SSE stream for real-time logs |

#### Users (Admin only)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users` | List users |
| POST | `/api/users` | Create user |
| PUT | `/api/users/:id` | Update user |
| DELETE | `/api/users/:id` | Delete user |

#### Global Variables
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/variables` | List variables |
| POST | `/api/variables` | Create variable |
| PUT | `/api/variables/:id` | Update variable |
| DELETE | `/api/variables/:id` | Delete variable |

#### System Settings (Admin only)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/settings` | Get all system settings |
| PUT | `/api/settings` | Update system settings (batch) |
| POST | `/api/settings/telegram/test` | Send test message via Telegram Bot |
| POST | `/api/settings/telegram/start` | Start Telegram Bot |
| POST | `/api/settings/telegram/stop` | Stop Telegram Bot |

### 8.2 API Response Format

```typescript
// Success
{
  "success": true,
  "data": { ... }
}

// Success with pagination
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 150,
    "totalPages": 8
  }
}

// Error
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid cron expression"
  }
}
```

### 8.3 Authentication & Authorization
- **NextAuth.js v5** with **Credentials Provider**
- **JWT Session** stored in HTTP-only cookie
- **Middleware** ใน `middleware.ts` เพื่อ protect ทุก route ยกเว้น `/login`
- **Role-based**: `admin` สามารถจัดการ User, `user` จัดการเฉพาะ Jobs/Tasks

### 8.4 Rate Limiting
- ใช้ simple in-memory rate limiter (ไม่ต้อง Redis สำหรับผู้ใช้น้อย)
- Limit: 100 requests/minute per user

---

## 9. UI/UX Design

### 9.1 Page Structure (App Router)

```
app/
├── layout.tsx              # Root layout + ThemeProvider + AuthProvider
├── (auth)/
│   └── login/
│       └── page.tsx        # Login page
├── (dashboard)/
│   ├── layout.tsx          # Dashboard layout (sidebar + topbar)
│   ├── page.tsx            # Dashboard home (overview)
│   ├── jobs/
│   │   ├── page.tsx        # Job list
│   │   ├── [id]/
│   │   │   ├── page.tsx    # Job detail + Task list (DnD sortable)
│   │   │   ├── schedules/
│   │   │   │   └── page.tsx # Job schedules (multi-schedule management)
│   │   │   ├── settings/
│   │   │   │   └── page.tsx # Job settings (notification)
│   │   │   └── executions/
│   │   │       └── page.tsx # Execution history
│   │   └── new/
│   │       └── page.tsx    # Create job
│   ├── logs/
│   │   └── page.tsx        # Activity logs (real-time)
│   ├── variables/
│   │   └── page.tsx        # Global variables management
│   └── admin/
│       ├── users/
│       │   └── page.tsx    # User management (admin only)
│       └── settings/
│           └── page.tsx    # System settings (Telegram Bot, timezone)
```

### 9.2 Key UI Components

#### Job Detail Page (Task Management)
```
┌─────────────────────────────────────────────────────┐
│ Job: Daily Report Generation          [▶ Run] [⚙]  │
│ Schedules:                                          │
│   🟢 Cron: 0 8 * * 1-5 (ทุกวันจันทร์-ศุกร์ 08:00)  │
│   🟢 Date: 2026-12-31T23:59:00 (one-time)          │
│   Next run: 2026-03-04 08:00:00                     │
├─────────────────────────────────────────────────────┤
│                                                     │
│  Tasks (drag to reorder)          [+ Add Task]      │
│  ┌─────────────────────────────────────────────┐   │
│  │ ☰ 1. 📁 Create Report Folder    ✅ ⚡ 📋 🗑 │   │
│  │      on_failure: continue                    │   │
│  ├─────────────────────────────────────────────┤   │
│  │ ☰ 2. 🗄  Query Sales Data       ✅ ⚡ 📋 🗑 │   │
│  │      on_failure: stop_job                    │   │
│  ├─────────────────────────────────────────────┤   │
│  │ ☰ 3. 📊 Run Excel Macro         ✅ ⚡ 📋 🗑 │   │
│  │      on_failure: stop_job                    │   │
│  ├─────────────────────────────────────────────┤   │
│  │ ☰ 4. 📧 Send Report Email       ✅ ⚡ 📋 🗑 │   │
│  │      on_failure: continue                    │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  Legend: ☰ drag │ ✅ toggle │ ⚡ run │ 📋 duplicate │ 🗑 delete │
└─────────────────────────────────────────────────────┘
```

#### Real-Time Log Viewer
```
┌──────────────────────────────────────────────────────┐
│ Activity Logs                    🔴 Live   [Filter ▾]│
├──────────────────────────────────────────────────────┤
│ 14:30:05 [INFO]  [job:daily-report] Job started      │
│ 14:30:05 [INFO]  [task:create-folder] Creating dir.. │
│ 14:30:06 [OK]    [task:create-folder] Done (0.8s)    │
│ 14:30:06 [INFO]  [task:query-sales] Connecting SQL.. │
│ 14:30:08 [OK]    [task:query-sales] 1,523 rows (2s)  │
│ 14:30:08 [INFO]  [task:excel-macro] Running macro..  │
│ 14:30:15 [OK]    [task:excel-macro] Done (7s)        │
│ 14:30:15 [INFO]  [task:send-email] Sending email..   │
│ 14:30:17 [OK]    [task:send-email] Sent to 3 (2s)    │
│ 14:30:17 [OK]    [job:daily-report] Job completed ✓  │
│ ▌  (auto-scroll)                                     │
└──────────────────────────────────────────────────────┘
```

### 9.3 Dark/Light Theme Implementation

```typescript
// app/layout.tsx
import { ThemeProvider } from 'next-themes';

export default function RootLayout({ children }) {
  return (
    <html lang="th" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}

// tailwind.config.ts
export default {
  darkMode: 'class',  // ← syncs with next-themes attribute="class"
  // ...
}
```

Theme Toggle Component (`shadcn/ui` based):
```tsx
'use client';
import { useTheme } from 'next-themes';
import { Sun, Moon } from 'lucide-react';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
      <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
    </button>
  );
}
```

---

## 10. Scalability & Performance

### 10.1 Performance Optimizations
| Area | Strategy |
|---|---|
| **SQLite** | WAL mode, prepared statements, indexes on frequently queried columns |
| **Job Loading** | In-memory cache of Job definitions, refresh on mutation |
| **Log Cleanup** | Background cron job ลบ logs เก่ากว่า 90 วัน |
| **SSE Connections** | Max 50 concurrent listeners, auto-cleanup on disconnect |
| **Excel Generation** | Streaming mode (`ExcelJS.stream.xlsx.WorkbookWriter`) สำหรับ dataset > 100K rows |
| **SQL Queries** | Connection pooling via `mssql` (max 10 connections per target server) |

### 10.2 Concurrency
- **Job Execution Queue**: ใช้ simple async queue จำกัดไม่เกิน 5 Jobs ทำพร้อมกัน
- **Task Execution**: Sequential ภายใน Job (ตามลำดับ)
- **SQLite Locking**: WAL mode รองรับ concurrent reads, serialized writes

### 10.3 Scaling Limitation
- **ไม่ต้อง Scale Horizontally** — Single server สำหรับ internal team
- ถ้าต้องการ scale ในอนาคต: เปลี่ยน SQLite → PostgreSQL, เพิ่ม Redis สำหรับ job queue

---

## 11. Reliability & Fault Tolerance

### 11.1 SPOF Analysis & Mitigation

| SPOF | Mitigation |
|---|---|
| **Server Down** | Windows Service auto-restart (PM2/node-windows) |
| **SQLite Corruption** | WAL mode + daily backup via scheduled task |
| **COM Process Hang** | Timeout บน VBScript execution (default 5 min) |
| **SMTP Failure** | Retry 3 ครั้ง with exponential backoff |
| **SQL Server Unreachable** | Connection timeout + retry policy |

### 11.2 Error Handling
```
Task Execution Error Flow:
─────────────────────────
Task fails
  ├── Log error to DB + SSE
  ├── If on_failure = 'stop_job'
  │     ├── Mark Job Execution as 'failed'
  │     ├── Skip remaining tasks
  │     └── Send failure notification
  └── If on_failure = 'continue'
        ├── Mark this Task as 'failed'
        └── Continue to next Task
```

### 11.3 Database Backup
```typescript
// Scheduled daily backup using croner (internal)
import { Cron } from 'croner';
import fs from 'fs-extra';

new Cron('0 2 * * *', async () => {  // 02:00 AM daily
  const backupDir = './backups';
  await fs.ensureDir(backupDir);
  const timestamp = dayjs().format('YYYY-MM-DD_HH-mm');
  await fs.copy('./data/dailyautomate.db', `${backupDir}/dailyautomate_${timestamp}.db`);
  // Keep only last 7 backups
  const files = (await fs.readdir(backupDir)).sort().reverse();
  for (const file of files.slice(7)) {
    await fs.remove(`${backupDir}/${file}`);
  }
});
```

---

## 12. Security Design

### 12.1 Authentication
- **NextAuth.js v5** with Credentials Provider
- Password hashed with **bcryptjs** (12 rounds)
- **JWT Session** in HTTP-only, Secure, SameSite=Strict cookie

### 12.2 Authorization
| Role | Permissions |
|---|---|
| `admin` | ทุกอย่าง + User Management |
| `user` | Job/Task CRUD, Run Jobs, View Logs |

### 12.3 Data Protection
| Concern | Implementation |
|---|---|
| **Passwords in Task Config** | Encrypted with AES-256-GCM before storing in DB (key from env) |
| **HTTPS** | ใช้ Reverse Proxy (IIS/Nginx) ด้านหน้า |
| **SQL Injection** | Drizzle ORM parameterized queries, mssql tagged template literals |
| **XSS** | React auto-escaping + Content-Security-Policy headers |
| **CSRF** | NextAuth.js built-in CSRF token |

### 12.4 Secret Management
```env
# .env.local
AUTH_SECRET=<random-32-bytes>
ENCRYPTION_KEY=<random-32-bytes-hex>
```

---

## 13. Monitoring & Observability

### 13.1 Built-in Monitoring Dashboard
```
┌────────────────────────────────────────────────────┐
│  Dashboard Overview                                 │
├──────────┬──────────┬──────────┬──────────────────┤
│  Jobs    │ Running  │  Failed  │  Success Rate     │
│  32      │  2       │  1       │  96.8%            │
├──────────┴──────────┴──────────┴──────────────────┤
│  Recent Executions                                  │
│  ┌──────────────────────────────────────────────┐  │
│  │ daily-report       ✅ Success  08:00  1m 23s │  │
│  │ backup-data        ✅ Success  06:00  5m 12s │  │
│  │ send-invoices      ❌ Failed   09:00  0m 45s │  │
│  └──────────────────────────────────────────────┘  │
│                                                     │
│  System Health                                      │
│  CPU: 12% │ Memory: 456MB │ DB Size: 234MB         │
└─────────────────────────────────────────────────────┘
```

### 13.2 Logging Strategy
| Level | Use Case |
|---|---|
| `debug` | Variable resolution, SQL queries (development only) |
| `info` | Task started/completed, Job started/completed |
| `warn` | Retry attempts, slow queries (>5s) |
| `error` | Task failure, notification failure, system errors |

### 13.3 Log Retention
- **Activity Logs**: 90 วัน (configurable)
- **Execution History**: 365 วัน
- **Cleanup Job**: Internal cron ทุกวัน เวลา 03:00

---

## 14. Deployment Architecture

### 14.1 Production Deployment (Windows Server)

```
┌─────────────────────────────────────────┐
│         Windows Server                   │
│                                          │
│  ┌────────────────────────────────────┐  │
│  │ IIS / Nginx (Reverse Proxy)        │  │
│  │  - HTTPS termination               │  │
│  │  - Port 443 → localhost:3000      │  │
│  └──────────────┬─────────────────────┘  │
│                 │                         │
│  ┌──────────────▼─────────────────────┐  │
│  │ PM2 / node-windows                 │  │
│  │  - Auto-restart on crash           │  │
│  │  - Run as Windows Service          │  │
│  ├────────────────────────────────────┤  │
│  │ Next.js App (Port 3000)            │  │
│  │  - NODE_ENV=production             │  │
│  │  - next start                      │  │
│  └──────────────┬─────────────────────┘  │
│                 │                         │
│  ┌──────────────▼─────────────────────┐  │
│  │ SQLite Database                    │  │
│  │  - D:/DailyAutomate/data/app.db   │  │
│  │  - D:/DailyAutomate/backups/       │  │
│  └────────────────────────────────────┘  │
│                                          │
│  ┌────────────────────────────────────┐  │
│  │ MS Office (COM Server)             │  │
│  │  - Excel.Application               │  │
│  │  - Access.Application              │  │
│  └────────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

### 14.2 Process Management

ใช้ **PM2** หรือ **node-windows** สำหรับ:
- Auto-restart on crash
- Run as Windows Service
- Log rotation

```javascript
// ecosystem.config.js (PM2)
module.exports = {
  apps: [{
    name: 'dailyautomate',
    script: 'node_modules/.bin/next',
    args: 'start',
    cwd: 'D:/DailyAutomate',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    max_memory_restart: '1G',
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log'
  }]
};
```

### 14.3 Build & Deploy Script
```powershell
# deploy.ps1
Write-Host "Building DailyAutomate V4..."
npm run build
Write-Host "Restarting service..."
pm2 restart dailyautomate
Write-Host "Done!"
```

---

## 15. Trade-offs & Alternatives

### 15.1 Key Decisions

| Decision | Chosen | Alternative | Why Chosen |
|---|---|---|---|
| **Database** | SQLite | PostgreSQL | Zero-config, embedded, ไม่ต้อง admin database, เพียงพอสำหรับ 10 users |
| **ORM** | Drizzle | Prisma | Lighter weight, native SQLite support, no heavy CLI |
| **Scheduler** | croner | node-cron, node-schedule, bree | Zero deps, TypeScript built-in, cron+date+ISO, L/W/#/seconds/year, pause/resume, 4M downloads/week |
| **Telegram Bot** | grammy | node-telegram-bot-api, telegraf | TypeScript native, 1.2M downloads/week, middleware system, command handler, actively maintained |
| **Excel COM** | VBScript via child_process | node-com, winax | ไม่ต้องพึ่ง native addon, VBScript เสถียรกว่าบน Windows |
| **Real-Time** | SSE | WebSocket (Socket.IO) | Simpler for one-way streaming (logs), no extra server |
| **Auth** | NextAuth.js | Custom JWT | Battle-tested, session management, CSRF built-in |
| **DnD** | @dnd-kit | react-beautiful-dnd | Actively maintained (rbd deprecated), accessible, lightweight |
| **UI Kit** | shadcn/ui | Ant Design, MUI | TailwindCSS native, copy-paste (no dependency), customizable |

### 15.2 Known Limitations
| Limitation | Mitigation |
|---|---|
| SQLite ไม่เหมาะกับ high concurrent writes | ใช้ WAL mode + serialized writes — เพียงพอสำหรับ use case นี้ |
| COM Automation ต้องติดตั้ง Office บน Server | ข้อกำหนดของระบบ — ไม่มีทางเลี่ยง |
| VBScript deprecated ใน Windows ใหม่ | มีแผนสำรองใช้ PowerShell COM interop |
| Single Server = Single Point of Failure | PM2 auto-restart, Database backup, Notification on failure |
| SSE ไม่รองรับ bidirectional | ไม่จำเป็น — Logs เป็น one-way stream |

---

## 16. Implementation Roadmap

### Phase 1: Foundation (สัปดาห์ 1–2)
| # | Task | Effort |
|---|---|---|
| 1.1 | Setup Next.js 15 + TailwindCSS + shadcn/ui | 1 day |
| 1.2 | Setup SQLite + Drizzle ORM + Schema + Migrations | 1 day |
| 1.3 | Implement Authentication (NextAuth + Login page) | 2 days |
| 1.4 | Implement User Management (CRUD + Roles) | 1 day |
| 1.5 | Dark/Light Theme (next-themes) | 0.5 day |
| 1.6 | Layout: Sidebar, Topbar, Navigation | 1 day |
| 1.7 | Activity Log System (DB + SSE + UI) | 2 days |

### Phase 2: Core Features (สัปดาห์ 3–4)
| # | Task | Effort |
|---|---|---|
| 2.1 | Job CRUD (API + UI) | 2 days |
| 2.2 | Task CRUD (API + UI) | 2 days |
| 2.3 | Task DnD Reorder (@dnd-kit) | 1 day |
| 2.4 | Task Duplicate, Enable/Disable, Failure Policy | 1 day |
| 2.5 | Global Variables System (CRUD + resolver) | 1.5 days |
| 2.6 | Multi-Schedule Engine (croner integration) | 2 days |
| 2.7 | Schedule CRUD (API + UI per job) | 1.5 days |
| 2.8 | Execution Engine (sequential task runner) | 2 days |

### Phase 3: Task Executors (สัปดาห์ 5–6)
| # | Task | Effort |
|---|---|---|
| 3.1 | Task: Folder Management (fs-extra) | 1 day |
| 3.2 | Task: SQL Server → Excel (mssql + exceljs) | 2 days |
| 3.3 | Task: Send Email (nodemailer) | 1.5 days |
| 3.4 | Task: Excel Macro (VBScript COM) | 2 days |
| 3.5 | Task: Access Macro (VBScript COM) | 1.5 days |
| 3.6 | Task Config Forms (per type) | 2 days |

### Phase 4: Notification & Polish (สัปดาห์ 7–8)
| # | Task | Effort |
|---|---|---|
| 4.1 | Email Notification (Job level) | 1 day |
| 4.2 | Telegram Notification (grammy) | 1 day |
| 4.3 | Telegram Bot Commands (grammy) | 2 days |
| 4.4 | System Settings Page (Telegram Bot, timezone) | 1 day |
| 4.5 | Job Settings Page (notification config per job) | 1 day |
| 4.6 | Execution History Page | 1 day |
| 4.7 | Dashboard Overview Page | 1 day |
| 4.8 | Log Viewer (real-time + filter + search) | 1.5 days |
| 4.9 | Database Backup System | 0.5 day |
| 4.10 | Testing & Bug Fixes | 3 days |

### Phase 5: Production Ready (สัปดาห์ 9)
| # | Task | Effort |
|---|---|---|
| 5.1 | Security Review (password encryption, HTTPS) | 1 day |
| 5.2 | PM2/node-windows Service Setup | 0.5 day |
| 5.3 | IIS Reverse Proxy Configuration | 0.5 day |
| 5.4 | User Documentation | 1 day |
| 5.5 | Production Deployment | 1 day |

### Total Estimated Effort: ~10 สัปดาห์ (1 Developer)

### Risk Assessment
| Risk | Impact | Probability | Mitigation |
|---|---|---|---|
| COM Automation ไม่เสถียร | High | Medium | Timeout + Retry + Kill Process |
| SQLite Lock Contention | Medium | Low | WAL mode + Connection queue |
| Office ไม่ได้ติดตั้งบน Server | High | Low | ตรวจสอบ Prerequisite ก่อน Deploy |
| Large dataset ทำให้ Excel Timeout | Medium | Medium | Streaming XLSX Writer + limit rows |
| VBScript ถูก Deprecate | Medium | Low | เตรียม PowerShell alternative |

---

## 17. Dependency Summary

### package.json (estimated)
```json
{
  "dependencies": {
    "next": "15.1.0",
    "react": "19.0.0",
    "react-dom": "19.0.0",
    "next-themes": "0.4.6",
    "next-auth": "5.0.0-beta.25",
    "bcryptjs": "2.4.3",
    "better-sqlite3": "12.0.1",
    "drizzle-orm": "0.40.0",
    "drizzle-kit": "0.30.0",
    "croner": "10.0.0",
    "cronstrue": "2.50.0",
    "mssql": "12.2.0",
    "exceljs": "4.4.0",
    "nodemailer": "8.11.0",
    "grammy": "1.41.0",
    "fs-extra": "11.3.0",
    "dayjs": "1.11.13",
    "@dnd-kit/core": "6.3.1",
    "@dnd-kit/sortable": "10.0.0",
    "@dnd-kit/utilities": "3.2.2",
    "zod": "3.23.8",
    "react-hook-form": "7.54.0",
    "@hookform/resolvers": "3.9.1",
    "lucide-react": "0.469.0",
    "sonner": "1.7.0",
    "class-variance-authority": "0.7.1",
    "clsx": "2.1.1",
    "tailwind-merge": "2.6.0"
  },
  "devDependencies": {
    "typescript": "5.7.2",
    "@types/node": "22.10.2",
    "@types/react": "19.0.2",
    "@types/better-sqlite3": "^7.6.12",
    "@types/fs-extra": "^11.0.4",
    "@types/bcryptjs": "^2.4.6",
    "@types/nodemailer": "^6.4.17",
    "tailwindcss": "3.4.17",
    "postcss": "8.4.49",
    "autoprefixer": "10.4.20"
  }
}
```

> **หมายเหตุ**: `shadcn/ui` ไม่ใช่ npm package — ติดตั้งผ่าน CLI:
> ```bash
> npx shadcn@latest init
> npx shadcn@latest add button card dialog dropdown-menu input label select table textarea toast
> ```

---

## 18. Folder Structure

```
DailyAutomateV4/
├── app/
│   ├── layout.tsx
│   ├── (auth)/
│   │   └── login/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── page.tsx                          # Dashboard
│   │   ├── jobs/
│   │   │   ├── page.tsx                      # Job list
│   │   │   ├── new/page.tsx                  # Create job
│   │   │   └── [id]/
│   │   │       ├── page.tsx                  # Job detail + tasks
│   │   │       ├── settings/page.tsx         # Job settings
│   │   │       └── executions/page.tsx       # Execution history
│   │   ├── logs/page.tsx                     # Real-time logs
│   │   ├── variables/page.tsx                # Global variables
│   │   └── admin/users/page.tsx              # User management
│   └── api/
│       ├── auth/[...nextauth]/route.ts
│       ├── jobs/
│       │   ├── route.ts                      # GET (list), POST (create)
│       │   └── [id]/
│       │       ├── route.ts                  # GET, PUT, DELETE
│       │       ├── run/route.ts              # POST (manual run)
│       │       ├── duplicate/route.ts        # POST
│       │       ├── schedules/
│       │       │   ├── route.ts              # GET (list), POST (create)
│       │       │   └── [scheduleId]/
│       │       │       ├── route.ts          # PUT, DELETE
│       │       │       ├── toggle/route.ts   # PATCH
│       │       │       └── next-runs/route.ts # GET
│       │       └── tasks/
│       │           ├── route.ts              # GET (list), POST (create)
│       │           ├── reorder/route.ts      # PUT
│       │           └── [taskId]/
│       │               ├── route.ts          # GET, PUT, DELETE
│       │               ├── run/route.ts      # POST (manual run single)
│       │               ├── duplicate/route.ts
│       │               └── toggle/route.ts   # PATCH
│       ├── executions/[id]/route.ts
│       ├── logs/
│       │   ├── route.ts                      # GET (paginated)
│       │   └── stream/route.ts               # GET (SSE)
│       ├── users/
│       │   ├── route.ts
│       │   └── [id]/route.ts
│       └── variables/
│           ├── route.ts
│           └── [id]/route.ts
│       ├── settings/
│       │   ├── route.ts                      # GET, PUT (system settings)
│       │   └── telegram/
│       │       ├── test/route.ts             # POST (send test message)
│       │       ├── start/route.ts            # POST (start bot)
│       │       └── stop/route.ts             # POST (stop bot)
├── components/
│   ├── ui/                                    # shadcn/ui components
│   ├── layout/
│   │   ├── sidebar.tsx
│   │   ├── topbar.tsx
│   │   └── theme-toggle.tsx
│   ├── jobs/
│   │   ├── job-card.tsx
│   │   ├── job-form.tsx
│   │   └── job-settings-form.tsx
│   ├── tasks/
│   │   ├── task-list.tsx                      # DnD sortable list
│   │   ├── task-card.tsx
│   │   ├── task-form.tsx
│   │   └── config-forms/
│   │       ├── folder-config.tsx
│   │       ├── sql-to-excel-config.tsx
│   │       ├── email-config.tsx
│   │       ├── excel-macro-config.tsx
│   │       └── access-macro-config.tsx
│   └── logs/
│       └── log-viewer.tsx                     # Real-time SSE viewer
├── lib/
│   ├── db/
│   │   ├── index.ts                           # better-sqlite3 instance
│   │   ├── schema.ts                          # Drizzle schema
│   │   └── migrations/
│   ├── auth/
│   │   └── config.ts                          # NextAuth config
│   ├── engine/
│   │   ├── scheduler.ts                       # croner management (multi-schedule)
│   │   ├── executor.ts                        # Job execution engine
│   │   └── tasks/
│   │       ├── folder-manager.ts
│   │       ├── sql-to-excel.ts
│   │       ├── send-email.ts
│   │       ├── excel-macro.ts
│   │       └── access-macro.ts
│   ├── notifications/
│   │   ├── email.ts
│   │   └── telegram.ts
│   ├── telegram-bot/
│   │   ├── index.ts                           # grammy Bot init + commands
│   │   └── commands.ts                        # Command handlers
│   ├── variables/
│   │   └── resolver.ts                        # Variable template resolver
│   ├── logger/
│   │   └── index.ts                           # Log + SSE emitter
│   └── utils/
│       ├── crypto.ts                          # AES encryption for secrets
│       └── helpers.ts
├── data/                                       # SQLite database files
│   └── .gitkeep
├── backups/                                    # DB backups
│   └── .gitkeep
├── drizzle.config.ts
├── middleware.ts                               # Auth middleware
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── .env.local
```

---

*Document Version: 1.1*
*Updated: 2026-03-03*
*Changes: Added multi-schedule support (croner), Telegram Bot Commands (grammy), job_schedules table, system_settings table*
*Author: System Architecture Team*
