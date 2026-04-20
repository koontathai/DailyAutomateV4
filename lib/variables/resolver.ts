import dayjs from 'dayjs'

export function resolveVariables(
  template: string,
  customVars?: Record<string, string>
): string {
  if (!template) return template

  let result = template

  result = result.replace(
    /\{\{(DATE|TIME|DATETIME)([+-]\d+[DMYHms])?:(.+?)\}\}/g,
    (_match, type: string, offset: string | undefined, format: string) => {
      let d = dayjs()
      if (offset) {
        const amount = parseInt(offset.slice(0, -1))
        const unitChar = offset.slice(-1)
        const unitMap: Record<string, string> = {
          D: 'day',
          M: 'month',
          Y: 'year',
          H: 'hour',
          m: 'minute',
          s: 'second',
        }
        const unit = unitMap[unitChar] as dayjs.OpUnitType
        if (unit) {
          d = amount > 0 ? d.add(amount, unit as dayjs.ManipulateType) : d.subtract(Math.abs(amount), unit as dayjs.ManipulateType)
        }
      }
      return d.format(format)
    }
  )

  result = result.replace(/\{\{CUSTOM:(.+?)\}\}/g, (_match, varName: string) => {
    return customVars?.[varName] ?? _match
  })

  result = result.replace(/\{\{VAR:(.+?)\}\}/g, (_match, varName: string) => {
    return customVars?.[varName] ?? _match
  })

  return result
}

export function getAvailableVariables(): Array<{ pattern: string; description: string; example: string }> {
  return [
    { pattern: '{{DATE:YYYY-MM-DD}}', description: 'วันที่ปัจจุบัน', example: dayjs().format('YYYY-MM-DD') },
    { pattern: '{{DATE:DD/MM/YYYY}}', description: 'วันที่ปัจจุบัน (ไทย)', example: dayjs().format('DD/MM/YYYY') },
    { pattern: '{{TIME:HH:mm:ss}}', description: 'เวลาปัจจุบัน', example: dayjs().format('HH:mm:ss') },
    { pattern: '{{DATETIME:YYYY-MM-DD_HH-mm}}', description: 'วันที่และเวลา', example: dayjs().format('YYYY-MM-DD_HH-mm') },
    { pattern: '{{DATE-1D:YYYY-MM-DD}}', description: 'เมื่อวาน', example: dayjs().subtract(1, 'day').format('YYYY-MM-DD') },
    { pattern: '{{DATE+1D:YYYY-MM-DD}}', description: 'พรุ่งนี้', example: dayjs().add(1, 'day').format('YYYY-MM-DD') },
    { pattern: '{{DATE-1M:YYYY-MM}}', description: 'เดือนก่อน', example: dayjs().subtract(1, 'month').format('YYYY-MM') },
    { pattern: '{{DATE:ddd}}', description: 'ชื่อวันแบบสั้น', example: dayjs().format('ddd') },
    { pattern: '{{CUSTOM:varName}}', description: 'ตัวแปรที่กำหนดเอง', example: '(ค่าจาก Global Variables)' },
  ]
}