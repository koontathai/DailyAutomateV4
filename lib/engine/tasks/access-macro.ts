import { exec } from 'child_process'
import fs from 'fs-extra'
import path from 'path'
import os from 'os'
import { promisify } from 'util'
import { resolveVariables } from '@/lib/variables/resolver'

const execAsync = promisify(exec)

export interface AccessMacroConfig {
  accessFilePath: string
  macroName: string
  timeout?: number
}

export async function executeAccessMacro(config: AccessMacroConfig, variables: Record<string, string>): Promise<string> {
  const resolvedPath = resolveVariables(config.accessFilePath, variables)
  const macroName = config.macroName
  const timeout = config.timeout || 300000

  if (!await fs.pathExists(resolvedPath)) {
    throw new Error(`ไม่พบไฟล์ Access: ${resolvedPath}`)
  }

  const vbsContent = `
Dim accessApp
Set accessApp = CreateObject("Access.Application")
accessApp.Visible = False
accessApp.OpenCurrentDatabase "${resolvedPath.replace(/\\/g, '\\\\')}"
accessApp.DoCmd.RunMacro "${macroName}"
accessApp.CloseCurrentDatabase
accessApp.Quit
Set accessApp = Nothing
`.trim()

  const tempVbsPath = path.join(os.tmpdir(), `access_macro_${Date.now()}.vbs`)

  try {
    await fs.writeFile(tempVbsPath, vbsContent, 'utf-8')
    const { stdout, stderr } = await execAsync(`cscript.exe //Nologo "${tempVbsPath}"`, {
      timeout,
    })

    if (stderr && !stderr.includes('Microsoft')) {
      console.warn('Access Macro stderr:', stderr)
    }

    return `รัน Access Macro "${macroName}" สำเร็จ`
  } catch (error: any) {
    if (error.code === 'ETIMEDOUT' || error.killed) {
      throw new Error(`Access Macro หมดเวลา (${timeout}ms)`)
    }
    throw new Error(`Access Macro ล้มเหลว: ${error.message}`)
  } finally {
    try {
      await fs.remove(tempVbsPath)
    } catch {}
  }
}
