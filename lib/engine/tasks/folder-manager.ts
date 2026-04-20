import fs from 'fs-extra'
import { resolveVariables } from '@/lib/variables/resolver'

export interface FolderMgmtConfig {
  action: 'create' | 'delete'
  path: string
}

export async function executeFolderMgmt(config: FolderMgmtConfig, variables: Record<string, string>): Promise<string> {
  const resolvedPath = resolveVariables(config.path, variables)

  if (config.action === 'create') {
    await fs.ensureDir(resolvedPath)
    return `สร้างโฟลเดอร์สำเร็จ: ${resolvedPath}`
  }

  if (config.action === 'delete') {
    if (await fs.pathExists(resolvedPath)) {
      await fs.remove(resolvedPath)
    }
    return `ลบโฟลเดอร์สำเร็จ: ${resolvedPath}`
  }

  throw new Error(`การดำเนินการไม่รู้จัก: ${config.action}`)
}
