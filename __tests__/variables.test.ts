import { describe, it, expect } from 'vitest'
import { resolveVariables, getAvailableVariables } from '@/lib/variables/resolver'

describe('resolveVariables', () => {
  it('should resolve DATE variable', () => {
    const result = resolveVariables('{{DATE:YYYY-MM-DD}}')
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('should resolve TIME variable', () => {
    const result = resolveVariables('{{TIME:HH:mm}}')
    expect(result).toMatch(/^\d{2}:\d{2}$/)
  })

  it('should resolve CUSTOM variable with customVars', () => {
    const result = resolveVariables('Hello {{CUSTOM:name}}', { name: 'World' })
    expect(result).toBe('Hello World')
  })

  it('should resolve VAR variable with customVars', () => {
    const result = resolveVariables('Path: {{VAR:report_path}}', { report_path: 'D:/Reports' })
    expect(result).toBe('Path: D:/Reports')
  })

  it('should keep unresolved variables as-is', () => {
    const result = resolveVariables('Hello {{CUSTOM:missing}}')
    expect(result).toBe('Hello {{CUSTOM:missing}}')
  })

  it('should handle multiple variables in one string', () => {
    const result = resolveVariables('{{DATE:YYYY-MM-DD}} {{TIME:HH:mm}}')
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)
  })

  it('should return unchanged string without variables', () => {
    const result = resolveVariables('Hello World')
    expect(result).toBe('Hello World')
  })

  it('should return empty string for empty input', () => {
    expect(resolveVariables('')).toBe('')
  })
})

describe('getAvailableVariables', () => {
  it('should return array of variable patterns', () => {
    const vars = getAvailableVariables()
    expect(vars.length).toBeGreaterThan(0)
    expect(vars[0]).toHaveProperty('pattern')
    expect(vars[0]).toHaveProperty('description')
    expect(vars[0]).toHaveProperty('example')
  })
})
