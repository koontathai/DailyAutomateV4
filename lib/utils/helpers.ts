import dayjs from 'dayjs'

export function generateId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function formatDate(date: string | Date, format: string = 'YYYY-MM-DD HH:mm:ss'): string {
  return dayjs(date).format(format)
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  const seconds = Math.floor(ms / 1000)
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}m ${remainingSeconds}s`
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'success':
      return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
    case 'failed':
    case 'error':
      return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
    case 'running':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
    case 'cancelled':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
    case 'skipped':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
  }
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'success':
      return 'สำเร็จ'
    case 'failed':
      return 'ล้มเหลว'
    case 'running':
      return 'กำลังทำงาน'
    case 'cancelled':
      return 'ยกเลิก'
    case 'skipped':
      return 'ข้าม'
    default:
      return status
  }
}

export function getTaskTypeLabel(type: string): string {
  switch (type) {
    case 'folder_mgmt':
      return 'จัดการโฟลเดอร์'
    case 'sql_to_excel':
      return 'SQL → Excel'
    case 'send_email':
      return 'ส่งอีเมล'
    case 'excel_macro':
      return 'Excel Macro'
    case 'access_macro':
      return 'Access Macro'
    default:
      return type
  }
}

export function getTaskTypeIcon(type: string): string {
  switch (type) {
    case 'folder_mgmt':
      return '📁'
    case 'sql_to_excel':
      return '📊'
    case 'send_email':
      return '📧'
    case 'excel_macro':
      return '📗'
    case 'access_macro':
      return '📙'
    default:
      return '📄'
  }
}