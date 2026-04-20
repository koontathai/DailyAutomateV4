# 📘 คู่มือติดตั้งและใช้งาน DailyAutomate V4

ระบบ Job Scheduler อัตโนมัติ — สร้างด้วย Next.js 15, SQLite, Drizzle ORM

---

## 📋 สารบัญ

1. [ข้อกำหนดระบบ](#-ข้อกำหนดระบบ)
2. [ติดตั้ง](#-ติดตั้ง)
3. [ตั้งค่า Environment Variables](#-ตั้งค่า-environment-variables)
4. [เตรียมฐานข้อมูล](#-เตรียมฐานข้อมูล)
5. [เริ่มใช้งาน](#-เริ่มใช้งาน)
6. [ใช้งานครั้งแรก](#-ใช้งานครั้งแรก)
7. [Production Deployment](#-production-deployment)
8. [Telegram Bot Setup](#-telegram-bot-setup)
9. [คำสั่งที่ใช้งานบ่อย](#-คำสั่งที่ใช้งานบ่อย)
10. [แก้ไขปัญหา](#-แก้ไขปัญหา)

---

## 🔧 ข้อกำหนดระบบ

### Software ที่ต้องมี
| รายการ | Version | หมายเหตุ |
|--------|---------|----------|
| Node.js | 20.x+ | [ดาวน์โหลด](https://nodejs.org/) |
| npm | 10.x+ | มาพร้อมกับ Node.js |
| Windows Server | 2019+ | สำหรับรัน Excel/Access Macro |

### สำหรับ Task ประเภท SQL → Excel
- SQL Server ที่เข้าถึงได้ผ่าน network

### สำหรับ Task ประเภท Excel/Access Macro
- Microsoft Excel ติดตั้งแล้ว (สำหรับ Excel Macro)
- Microsoft Access ติดตั้งแล้ว (สำหรับ Access Macro)

---

## 📦 ติดตั้ง

### 1. Clone หรือ Copy โปรเจกต์
```bash
cd D:\Project\Program\AI\DailyAutomateV4
```

### 2. ติดตั้ง Dependencies
```bash
npm install
```

### 3. ตรวจสอบการติดตั้ง
```bash
npm run lint
npx tsc --noEmit
```
ต้องไม่มี error

---

## 🔐 ตั้งค่า Environment Variables

### 1. คัดลอกไฟล์ตัวอย่าง
```bash
copy .env.local.example .env.local
```

### 2. สร้าง AUTH_SECRET
```bash
openssl rand -base64 32
```
หรือใช้ PowerShell:
```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

### 3. สร้าง ENCRYPTION_KEY
```bash
openssl rand -hex 32
```
หรือใช้ PowerShell:
```powershell
(1..32 | ForEach-Object { "{0:x2}" -f (Get-Random -Minimum 0 -Maximum 256) }) -join ""
```

### 4. แก้ไขไฟล์ `.env.local`
```env
# Authentication Secret (จากขั้นตอนที่ 2)
AUTH_SECRET=วางค่าที่ได้จากขั้นตอนที่ 2

# Encryption Key (จากขั้นตอนที่ 3 — 64 ตัวอักษร hex)
ENCRYPTION_KEY=วางค่าที่ได้จากขั้นตอนที่ 3

# Database Path (SQLite)
DATABASE_PATH=./data/dailyautomate.db
```

---

## 🗄️ เตรียมฐานข้อมูล

### วิธีที่ 1: ใช้ Seed Script (แนะนำ)
```bash
npm run db:seed
```
คำสั่งนี้จะ:
- สร้างตารางทั้งหมด (9 tables)
- สร้างผู้ใช้ admin (username: `admin`, password: `admin123`)
- สร้าง system settings เบื้องต้น

### วิธีที่ 2: ใช้ Drizzle Push
```bash
npm run db:push
```
สร้างตารางจาก schema โดยไม่ seed ข้อมูล

### วิธีที่ 3: ใช้ Migrations
```bash
npm run db:generate   # สร้าง migration file
npm run db:migrate    # รัน migration
```

### ตรวจสอบฐานข้อมูล
```bash
npm run db:studio
```
เปิด Drizzle Studio ที่ `http://localhost:3000` เพื่อดูข้อมูล

---

## 🚀 เริ่มใช้งาน

### Development Mode
```bash
npm run dev
```
เปิดเบราว์เซอร์ไปที่ `http://localhost:3000`

### Production Mode
```bash
npm run build
npm run start
```

---

## 👤 ใช้งานครั้งแรก

### 1. เข้าสู่ระบบ
- URL: `http://localhost:3000`
- Username: `admin`
- Password: `admin123`

### 2. เปลี่ยนรหัสผ่าน
ไปที่ **Admin → Users** → แก้ไขผู้ใช้ admin → ตั้งรหัสผ่านใหม่

### 3. ตั้งค่า Telegram Bot (ไม่บังคับ)
1. สร้าง Bot ผ่าน [@BotFather](https://t.me/BotFather)
2. ไปที่ **Admin → Settings**
3. กรอก Bot Token
4. กด "ทดสอบการเชื่อมต่อ"
5. เพิ่ม Chat ID ที่อนุญาต

### 4. สร้าง Job แรก
1. ไปที่ **Jobs** → **สร้างงานใหม่**
2. ตั้งชื่องาน เช่น "รายงานประจำวัน"
3. กด **สร้างงาน**

### 5. เพิ่ม Task
1. เปิด Job ที่สร้าง → กด **เพิ่ม Task**
2. เลือกประเภท Task:
   - **จัดการโฟลเดอร์** — สร้าง/ลบโฟลเดอร์
   - **SQL → Excel** — ดึงข้อมูลจาก SQL Server บันทึกเป็น Excel
   - **ส่งอีเมล** — ส่งอีเมลผ่าน SMTP
   - **Excel Macro** — รัน Macro ในไฟล์ Excel
   - **Access Macro** — รัน Macro ในไฟล์ Access
3. กรอกการตั้งค่า → กด **สร้าง Task**

### 6. ตั้งเวลาทำงาน
1. ไปที่แท็บ **ตารางเวลา** → **เพิ่มตารางเวลา**
2. เลือกประเภท:
   - **Cron** — ทำงานซ้ำตามกำหนด เช่น `0 8 * * 1-5` (ทุกวันจันทร์-ศุกร์ 08:00)
   - **Date** — ทำงานครั้งเดียว
   - **Interval** — ทำงานทุกช่วงเวลา เช่น `5m`, `1h`
3. กด **บันทึก**

### 7. รันทดสอบ
กดปุ่ม **รันทันที** เพื่อทดสอบ Job

---

## 🏭 Production Deployment

### วิธีที่ 1: ใช้ PM2 (แนะนำสำหรับ Windows Server)

#### 1. ติดตั้ง PM2
```bash
npm install -g pm2
```

#### 2. Build โปรเจกต์
```bash
npm run build
```

#### 3. เริ่มด้วย PM2
```bash
pm2 start ecosystem.config.js
```

#### 4. ตรวจสอบสถานะ
```bash
pm2 status
pm2 logs daily-automate-v4
```

#### 5. ตั้งให้เริ่มอัตโนมัติเมื่อ reboot
```bash
pm2 save
pm2 startup
```

### วิธีที่ 2: ใช้ Next.js Standalone

#### 1. Build
```bash
npm run build
```

#### 2. คัดลอกไฟล์ที่จำเป็น
```
standalone/
static/
public/
.env.local
data/
```

#### 3. เริ่มเซิร์ฟเวอร์
```bash
node standalone/server.js
```

### วิธีที่ 3: ใช้ GitHub Actions (CI/CD)

โปรเจกต์มี GitHub Actions config พร้อมใช้งานที่ `.github/workflows/ci-cd.yml`

#### ตั้งค่า Secrets ใน GitHub Repository
1. ไปที่ **Settings → Secrets and variables → Actions**
2. เพิ่ม Secrets:
   - `AUTH_SECRET` — ค่าจากขั้นตอน Environment Variables
   - `ENCRYPTION_KEY` — ค่าจากขั้นตอน Environment Variables
   - `DEPLOY_KEY` — SSH key สำหรับ deploy (ถ้ามี)

#### Workflow จะทำงานอัตโนมัติเมื่อ:
- Push ไป branch `main` หรือ `develop` → CI (lint + test + build)
- Push ไป branch `main` → CI + CD (deploy)

---

## 🤖 Telegram Bot Setup

### 1. สร้าง Bot
1. เปิด Telegram → ค้นหา `@BotFather`
2. ส่ง `/newbot`
3. ตั้งชื่อ Bot และ username
4. เก็บ **Token** ที่ได้รับ

### 2. หา Chat ID
1. เพิ่ม Bot เป็น contact
2. ส่งข้อความอะไรก็ได้ให้ Bot
3. เปิด URL: `https://api.telegram.org/bot<TOKEN>/getUpdates`
4. หา `"chat":{"id":xxxxxxxxx}` — นั่นคือ Chat ID

### 3. ตั้งค่าใน DailyAutomate
1. ไปที่ **Admin → Settings**
2. กรอก Bot Token
3. กรอก Chat ID (คั่นด้วย comma ถ้ามีหลายห้อง)
4. กด **ทดสอบการเชื่อมต่อ**
5. กด **เริ่ม Bot**

### 4. คำสั่งที่ใช้งานได้ใน Telegram
| คำสั่ง | คำอธิบาย | ตัวอย่าง |
|--------|----------|----------|
| `/help` | แสดงคำสั่งทั้งหมด | `/help` |
| `/jobs` | รายชื่องานทั้งหมด | `/jobs` |
| `/run <ชื่อ>` | สั่งรันงาน | `/run รายงานประจำวัน` |
| `/status` | งานที่กำลังรันอยู่ | `/status` |
| `/enable <ชื่อ>` | เปิดใช้งานงาน | `/enable รายงานประจำวัน` |
| `/disable <ชื่อ>` | ปิดใช้งานงาน | `/disable รายงานประจำวัน` |
| `/last <ชื่อ>` | ผลลัพธ์ล่าสุด | `/last รายงานประจำวัน` |

---

## 💻 คำสั่งที่ใช้งานบ่อย

| คำสั่ง | คำอธิบาย |
|--------|----------|
| `npm run dev` | เริ่ม development server |
| `npm run build` | Build สำหรับ production |
| `npm run start` | เริ่ม production server |
| `npm run lint` | ตรวจสอบโค้ดด้วย ESLint |
| `npm run test:run` | รัน tests ทั้งหมด |
| `npm run test:coverage` | รัน tests + ดู coverage |
| `npm run db:seed` | Seed ฐานข้อมูล |
| `npm run db:push` | Push schema ไปฐานข้อมูล |
| `npm run db:studio` | เปิด Drizzle Studio |
| `npx tsc --noEmit` | ตรวจสอบ TypeScript |

---

## 🔧 แก้ไขปัญหา

### ปัญหา: `ERESOLVE unable to resolve dependency tree`
**วิธีแก้:** โปรเจกต์มี `.npmrc` ที่ตั้งค่า `legacy-peer-deps=true` ไว้แล้ว ถ้ายังมีปัญหา:
```bash
npm install --legacy-peer-deps
```

### ปัญหา: `Database file not found`
**วิธีแก้:** ตรวจสอบว่าโฟลเดอร์ `data/` มีอยู่ และ path ใน `.env.local` ถูกต้อง
```bash
mkdir data
npm run db:seed
```

### ปัญหา: `AUTH_SECRET is missing`
**วิธีแก้:** สร้าง AUTH_SECRET และเพิ่มใน `.env.local`
```bash
# PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

### ปัญหา: `ENCRYPTION_KEY is invalid`
**วิธีแก้:** ENCRYPTION_KEY ต้องเป็น hex string 64 ตัวอักษร (32 bytes)
```bash
# PowerShell
(1..32 | ForEach-Object { "{0:x2}" -f (Get-Random -Minimum 0 -Maximum 256) }) -join ""
```

### ปัญหา: Telegram Bot ไม่ทำงาน
**วิธีแก้:**
1. ตรวจสอบว่า Bot Token ถูกต้อง
2. ตรวจสอบว่า Chat ID ถูกเพิ่มใน allowed list
3. ดู log ที่ console เมื่อเริ่ม server

### ปัญหา: Excel/Access Macro ไม่ทำงาน
**วิธีแก้:**
1. ตรวจสอบว่าติดตั้ง Microsoft Excel/Access แล้ว
2. ตรวจสอบ path ของไฟล์ถูกต้อง
3. ตรวจสอบว่า Macro มีอยู่จริงในไฟล์
4. ดู log ในหน้า Logs ของระบบ

### ปัญหา: Schedule ไม่ทำงานตามเวลา
**วิธีแก้:**
1. ตรวจสอบว่า Job เปิดใช้งาน (`isActive = true`)
2. ตรวจสอบว่า Schedule เปิดใช้งาน (`enabled = true`)
3. ตรวจสอบ Cron expression ถูกต้อง
4. Restart server เพื่อให้ schedule ถูก register ใหม่

### ปัญหา: Server ไม่เริ่ม Schedule ตอน startup
**วิธีแก้:** ตรวจสอบว่า `instrumentation.ts` มีอยู่และ Next.js 15 รองรับ (ต้องมี `NEXT_RUNTIME === 'nodejs'`)

---

## 📂 โครงสร้างโฟลเดอร์

```
DailyAutomateV4/
├── app/                          # Next.js App Router
│   ├── (auth)/login/             # หน้า Login
│   ├── (dashboard)/              # หน้า Dashboard
│   │   ├── jobs/                 # Jobs pages
│   │   ├── logs/                 # Activity Logs
│   │   ├── variables/            # Global Variables
│   │   └── admin/                # Admin pages
│   └── api/                      # API Routes (22 endpoints)
├── components/                   # React Components
│   ├── ui/                       # shadcn/ui components (17 items)
│   ├── layout/                   # Sidebar, Topbar, ThemeToggle
│   ├── tasks/                    # Task components + config forms
│   └── jobs/                     # Job components
├── lib/                          # Library Modules
│   ├── db/                       # Database (schema, connection)
│   ├── auth/                     # NextAuth config
│   ├── engine/                   # Execution + Schedule engines
│   │   ├── scheduler.ts          # Schedule engine (croner)
│   │   ├── executor.ts           # Job execution engine
│   │   ├── cron-jobs.ts          # Backup + Cleanup crons
│   │   └── tasks/                # 5 Task executors
│   ├── telegram-bot/             # Telegram Bot (grammy)
│   ├── variables/                # Variable resolver
│   ├── logger/                   # Logger + SSE
│   └── utils/                    # Crypto, helpers
├── data/                         # SQLite database
├── backups/                      # Database backups
├── __tests__/                    # Test files (22 tests)
├── scripts/                      # Seed script
├── instrumentation.ts            # Server startup hook
├── ecosystem.config.js           # PM2 config
└── .github/workflows/            # CI/CD
```

---

## 📞 ติดต่อและสนับสนุน

หากพบปัญหาหรือต้องการความช่วยเหลือ:
1. ตรวจสอบหน้า **Logs** ในระบบ
2. ดู log file ที่ `logs/pm2-error.log` (ถ้าใช้ PM2)
3. ตรวจสอบ `.env.local` ว่าตั้งค่าถูกต้อง

---

**DailyAutomate V4** — สร้างด้วย ❤️ สำหรับทีมที่ต้องการระบบ Job Scheduler ที่ง่ายและทรงพลัง
