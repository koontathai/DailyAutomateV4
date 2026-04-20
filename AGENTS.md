# AGENTS.md — DailyAutomate V4

> กฏและแนวทางสำหรับ AI Agent ที่ทำงานกับโครงการ DailyAutomate V4

---

## 1. ภาษาที่ใช้

- **ภาษาสื่อสารทั้งหมด**: ภาษาไทย
- **เอกสารทั้งหมด**: ภาษาไทย
- **Code Comments**: ภาษาไทย (ถ้ามี)
- **Variable/Function names**: ภาษาอังกฤษ (ตามมาตรฐาน naming conventions)

---

## 2. การออกแบบตาม SYSTEM_DESIGN.md

ทุกการเขียนโค้ดและออกแบบ **ต้อง** ปฏิบัติตาม `SYSTEM_DESIGN.md` อย่างเคร่งครัด:

- ใช้ Technology Stack ที่กำหนดไว้เท่านั้น
- ใช้ Library ที่ระบุไว้ในแต่ละหัวข้อ
- ปฏิบัติตาม Architecture, Component Design, Data Design ที่กำหนดไว้
- ห้ามเบี่ยงเบนจาก Design โดยไม่มีเหตุผลที่ดี

---

## 3. หลักการใช้ Library/Framework

**หลักการ: ห้ามเขียนเอง ต้องใช้ Library ที่มีอยู่แล้วเสมอ**

### ขั้นตอนการเลือก Library

1. **ค้นหา Library ที่เหมาะสม** - เปรียบเทียบ options ที่มีอยู่ในตลาด
2. **เปรียบเทียบ** - ดู weekly downloads, last published, features, dependencies
3. **เลือก Version ล่าสุดที่เสถียร** - ต้องเป็น stable version ล่าสุดเท่านั้น
4. **ตรวจสอบ** - ดูว่า compatible กับ project และ dependencies อื่นๆ

### เมื่อ Library ที่ต้องการไม่มีใน Design

ต้องหาและเปรียบเทียบ Library ที่เหมาะสมที่สุด โดยพิจารณาจาก:

- Weekly Downloads สูง
- Last published ไม่เกิน 6 เดือน
- TypeScript support หรือมี types
- Documentation ที่ดี
- Dependencies น้อย

---

## 4. การค้นหาและใช้งาน Skills

**สำคัญ: ก่อนลงมือทำทุกครั้ง ต้องตรวจสอบ Skills ก่อนเสมอ**

### ขั้นตอน

1. ใช้ `npx skills find [keyword]` เพื่อค้นหา skills ที่เกี่ยวข้อง
2. ตรวจสอบจำนวนการติดตั้ง (ต้องมากกว่า 1K ถึงจะแนะนำ)
3. ตรวจสอบ Source ว่ามาจากที่น่าเชื่อถือ
4. เลือก Skills ที่เหมาะสมกับโครงการนี้เท่านั้น

### Skills ที่เกี่ยวข้องกับโครงการนี้

| Category | Skill | สถานะ |
|----------|-------|-------|
| Next.js + React + TypeScript | `mindrally/skills@nextjs-react-typescript` | ติดตั้งแล้ว |

### หลักการติดตั้ง Skills

- ติดตั้งเฉพาะ Skills ที่จำเป็นต่อโครงการนี้เท่านั้น
- ห้ามติดตั้ง Skills ที่ไม่เกี่ยวข้อง
- ติดตั้งระดับโลก (`-g`) เพื่อใช้ข้ามโปรเจกต์ได้

---

## 5. Technology Stack ที่ใช้ในโครงการนี้

### Core

- **Framework**: Next.js 15 (App Router)
- **CSS**: TailwindCSS 3.4+
- **Theme**: next-themes 0.4.6
- **Database**: SQLite via better-sqlite3 12.x
- **ORM**: Drizzle ORM (latest)
- **Auth**: NextAuth.js 5 (Auth.js)

### Task Execution

- **SQL Server Client**: mssql 12.x
- **Excel File Creation**: exceljs 4.4.0
- **Email Sending**: nodemailer 8.x
- **Telegram Bot**: grammy 1.41.x
- **Folder Management**: fs-extra 11.x
- **Scheduling**: croner 10.x
- **Cron → Human-Readable**: cronstrue (latest)

### UI Components

- **Drag & Drop**: @dnd-kit/core + @dnd-kit/sortable 6.x
- **Icons**: lucide-react (latest)
- **Toast/Notification**: sonner (latest)
- **Forms**: react-hook-form + zod (latest)
- **Date Utility**: dayjs 1.x
- **UI Components**: shadcn/ui (latest)

---

## 6. สรุปขั้นตอนการทำงาน

```
1. รับ Task จาก User
2. อ่าน SYSTEM_DESIGN.md ทำความเข้าใจโครงสร้าง
3. ค้นหา Skills ที่เกี่ยวข้อง (npx skills find)
4. เปรียบเทียบ Library/Framework ที่จะใช้
5. วางแผนตาม Design และใช้ Library ที่เหมาะสม
6. ลงมือทำ
7. ตรวจสอบความถูกต้อง
```

---

## 7. หลักการสื่อสาร

- กระชับ ได้ใจความ
- ใช้ภาษาไทยทุกการสื่อสาร
- อธิบายเป็นขั้นตอนเมื่อจำเป็น
- แจ้งปัญหา/อุปสรรคทันทีเมื่อพบ
- เสนอทางเลือกเมื่อมีหลายแนวทาง
