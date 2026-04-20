import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  password: text('password').notNull(),
  displayName: text('display_name').notNull(),
  role: text('role').notNull().default('user'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
}, (table) => ({
  usernameIdx: index('idx_users_username').on(table.username),
}))

export const jobs = sqliteTable('jobs', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  notifyEmail: integer('notify_email', { mode: 'boolean' }).notNull().default(false),
  notifyEmailConfig: text('notify_email_config'),
  notifyEmailRecipients: text('notify_email_recipients'),
  notifyOnSuccess: integer('notify_on_success', { mode: 'boolean' }).notNull().default(false),
  notifyOnFailure: integer('notify_on_failure', { mode: 'boolean' }).notNull().default(true),
  notifyTelegram: integer('notify_telegram', { mode: 'boolean' }).notNull().default(false),
  telegramChatId: text('telegram_chat_id'),
  createdBy: text('created_by').references(() => users.id),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
})

export const jobSchedules = sqliteTable('job_schedules', {
  id: text('id').primaryKey(),
  jobId: text('job_id').notNull().references(() => jobs.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  expression: text('expression').notNull(),
  timezone: text('timezone'),
  description: text('description'),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
}, (table) => ({
  jobIdIdx: index('idx_schedules_job_id').on(table.jobId),
}))

export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(),
  jobId: text('job_id').notNull().references(() => jobs.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  type: text('type').notNull(),
  config: text('config').notNull(),
  order: integer('order').notNull().default(0),
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  onFailure: text('on_failure').notNull().default('stop_job'),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
}, (table) => ({
  jobIdIdx: index('idx_tasks_job_id').on(table.jobId),
  orderIdx: index('idx_tasks_order').on(table.jobId, table.order),
}))

export const jobExecutions = sqliteTable('job_executions', {
  id: text('id').primaryKey(),
  jobId: text('job_id').notNull().references(() => jobs.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('running'),
  triggerType: text('trigger_type').notNull().default('manual'),
  triggeredBy: text('triggered_by').references(() => users.id),
  startedAt: text('started_at').notNull().default('CURRENT_TIMESTAMP'),
  finishedAt: text('finished_at'),
  errorMessage: text('error_message'),
}, (table) => ({
  jobIdIdx: index('idx_executions_job_id').on(table.jobId),
  startedIdx: index('idx_executions_started').on(table.startedAt),
}))

export const taskExecutionLogs = sqliteTable('task_execution_logs', {
  id: text('id').primaryKey(),
  executionId: text('execution_id').notNull().references(() => jobExecutions.id, { onDelete: 'cascade' }),
  taskId: text('task_id').notNull().references(() => tasks.id, { onDelete: 'cascade' }),
  status: text('status').notNull().default('running'),
  startedAt: text('started_at').notNull().default('CURRENT_TIMESTAMP'),
  finishedAt: text('finished_at'),
  output: text('output'),
  errorMessage: text('error_message'),
}, (table) => ({
  executionIdx: index('idx_task_logs_execution').on(table.executionId),
}))

export const activityLogs = sqliteTable('activity_logs', {
  id: text('id').primaryKey(),
  timestamp: text('timestamp').notNull().default('CURRENT_TIMESTAMP'),
  level: text('level').notNull().default('info'),
  category: text('category').notNull(),
  message: text('message').notNull(),
  userId: text('user_id').references(() => users.id),
  jobId: text('job_id'),
  taskId: text('task_id'),
  executionId: text('execution_id'),
  meta: text('meta'),
}, (table) => ({
  timestampIdx: index('idx_activity_logs_timestamp').on(table.timestamp),
  categoryIdx: index('idx_activity_logs_category').on(table.category),
  jobIdx: index('idx_activity_logs_job').on(table.jobId),
}))

export const globalVariables = sqliteTable('global_variables', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  value: text('value').notNull(),
  description: text('description'),
  createdAt: text('created_at').notNull().default('CURRENT_TIMESTAMP'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
})

export const systemSettings = sqliteTable('system_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  description: text('description'),
  updatedAt: text('updated_at').notNull().default('CURRENT_TIMESTAMP'),
})

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type Job = typeof jobs.$inferSelect
export type NewJob = typeof jobs.$inferInsert
export type JobSchedule = typeof jobSchedules.$inferSelect
export type NewJobSchedule = typeof jobSchedules.$inferInsert
export type Task = typeof tasks.$inferSelect
export type NewTask = typeof tasks.$inferInsert
export type JobExecution = typeof jobExecutions.$inferSelect
export type NewJobExecution = typeof jobExecutions.$inferInsert
export type TaskExecutionLog = typeof taskExecutionLogs.$inferSelect
export type ActivityLog = typeof activityLogs.$inferSelect
export type GlobalVariable = typeof globalVariables.$inferSelect
export type SystemSetting = typeof systemSettings.$inferSelect
