import Database from 'better-sqlite3'
import { join } from 'path'
import bcrypt from 'bcryptjs'

const dbPath = join(process.cwd(), 'data', 'dailyautomate.db')
const db = new Database(dbPath)

db.pragma('journal_mode = WAL')

const createTables = `
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Jobs table
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL,
  description TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  notify_email INTEGER NOT NULL DEFAULT 0,
  notify_email_config TEXT,
  notify_email_recipients TEXT,
  notify_on_success INTEGER NOT NULL DEFAULT 0,
  notify_on_failure INTEGER NOT NULL DEFAULT 1,
  notify_telegram INTEGER NOT NULL DEFAULT 0,
  telegram_chat_id TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Job Schedules table
CREATE TABLE IF NOT EXISTS job_schedules (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  expression TEXT NOT NULL,
  timezone TEXT,
  description TEXT,
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_schedules_job_id ON job_schedules(job_id);

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL,
  config TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  enabled INTEGER NOT NULL DEFAULT 1,
  on_failure TEXT NOT NULL DEFAULT 'stop_job',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_tasks_job_id ON tasks(job_id);
CREATE INDEX IF NOT EXISTS idx_tasks_order ON tasks(job_id, "order");

-- Job Executions table
CREATE TABLE IF NOT EXISTS job_executions (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'running',
  trigger_type TEXT NOT NULL DEFAULT 'manual',
  triggered_by TEXT REFERENCES users(id),
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at TEXT,
  error_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_executions_job_id ON job_executions(job_id);
CREATE INDEX IF NOT EXISTS idx_executions_started ON job_executions(started_at);

-- Task Execution Logs table
CREATE TABLE IF NOT EXISTS task_execution_logs (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  execution_id TEXT NOT NULL REFERENCES job_executions(id) ON DELETE CASCADE,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'running',
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at TEXT,
  output TEXT,
  error_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_task_logs_execution ON task_execution_logs(execution_id);

-- Activity Logs table
CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  timestamp TEXT NOT NULL DEFAULT (datetime('now')),
  level TEXT NOT NULL DEFAULT 'info',
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  user_id TEXT REFERENCES users(id),
  job_id TEXT,
  task_id TEXT,
  execution_id TEXT,
  meta TEXT
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_timestamp ON activity_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_activity_logs_category ON activity_logs(category);
CREATE INDEX IF NOT EXISTS idx_activity_logs_job ON activity_logs(job_id);

-- Global Variables table
CREATE TABLE IF NOT EXISTS global_variables (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  name TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  description TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- System Settings table
CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`

async function seed() {
  console.log('Creating tables...')
  db.exec(createTables)

  console.log('Checking for existing admin user...')
  const existingAdmin = db.prepare('SELECT id FROM users WHERE username = ?').get('admin')

  if (!existingAdmin) {
    console.log('Creating admin user...')
    const hashedPassword = await bcrypt.hash('admin123', 12)
    db.prepare(`
      INSERT INTO users (id, username, password, display_name, role, is_active)
      VALUES (lower(hex(randomblob(16))), 'admin', ?, 'Administrator', 'admin', 1)
    `).run(hashedPassword)
    console.log('Admin user created: admin / admin123')
  } else {
    console.log('Admin user already exists')
  }

  console.log('Seeding system settings...')
  const settings = [
    ['telegram_bot_enabled', 'false', 'Enable/disable Telegram bot'],
    ['telegram_bot_token', '', 'Telegram bot token (encrypted)'],
    ['telegram_allowed_chat_ids', '[]', 'Allowed Telegram chat IDs (JSON array)'],
    ['default_timezone', 'Asia/Bangkok', 'Default timezone for schedules'],
  ]

  const insertSetting = db.prepare(`
    INSERT OR IGNORE INTO system_settings (key, value, description)
    VALUES (?, ?, ?)
  `)

  for (const [key, value, description] of settings) {
    insertSetting.run(key, value, description)
  }

  console.log('Database seeding completed!')
  db.close()
}

seed().catch(console.error)
