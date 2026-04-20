import { describe, it, expect } from 'vitest'
import { generateId, formatDate, formatDuration, getStatusColor, getStatusLabel, getTaskTypeLabel, getTaskTypeIcon } from '@/lib/utils/helpers'

describe('generateId', () => {
  it('should generate a 32 character hex string', () => {
    const id = generateId()
    expect(id).toHaveLength(32)
    expect(id).toMatch(/^[0-9a-f]+$/)
  })

  it('should generate unique IDs', () => {
    const id1 = generateId()
    const id2 = generateId()
    expect(id1).not.toBe(id2)
  })
})

describe('formatDate', () => {
  it('should format date with default format', () => {
    const result = formatDate('2026-01-15T10:30:00Z')
    expect(result).toContain('2026')
  })

  it('should format date with custom format', () => {
    const result = formatDate('2026-01-15T10:30:00Z', 'DD/MM/YYYY')
    expect(result).toBe('15/01/2026')
  })
})

describe('formatDuration', () => {
  it('should return ms for durations less than 1000ms', () => {
    expect(formatDuration(500)).toBe('500ms')
  })

  it('should return seconds for durations less than 60s', () => {
    expect(formatDuration(5000)).toBe('5s')
  })

  it('should return minutes and seconds for longer durations', () => {
    expect(formatDuration(125000)).toBe('2m 5s')
  })
})

describe('getStatusColor', () => {
  it('should return green for success', () => {
    expect(getStatusColor('success')).toContain('green')
  })

  it('should return red for failed', () => {
    expect(getStatusColor('failed')).toContain('red')
  })

  it('should return blue for running', () => {
    expect(getStatusColor('running')).toContain('blue')
  })
})

describe('getStatusLabel', () => {
  it('should return Thai labels', () => {
    expect(getStatusLabel('success')).toBe('สำเร็จ')
    expect(getStatusLabel('failed')).toBe('ล้มเหลว')
    expect(getStatusLabel('running')).toBe('กำลังทำงาน')
  })
})

describe('getTaskTypeLabel', () => {
  it('should return Thai labels for task types', () => {
    expect(getTaskTypeLabel('folder_mgmt')).toBe('จัดการโฟลเดอร์')
    expect(getTaskTypeLabel('sql_to_excel')).toBe('SQL → Excel')
    expect(getTaskTypeLabel('send_email')).toBe('ส่งอีเมล')
    expect(getTaskTypeLabel('excel_macro')).toBe('Excel Macro')
    expect(getTaskTypeLabel('access_macro')).toBe('Access Macro')
  })
})

describe('getTaskTypeIcon', () => {
  it('should return emoji icons for task types', () => {
    expect(getTaskTypeIcon('folder_mgmt')).toBe('📁')
    expect(getTaskTypeIcon('sql_to_excel')).toBe('📊')
    expect(getTaskTypeIcon('send_email')).toBe('📧')
  })
})
