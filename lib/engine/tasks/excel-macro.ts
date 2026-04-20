import { exec } from 'child_process'
import fs from 'fs-extra'
import path from 'path'
import os from 'os'
import { promisify } from 'util'
import { resolveVariables } from '@/lib/variables/resolver'

const execAsync = promisify(exec)

export interface ExcelMacroConfig {
  excelFilePath: string
  macroName: string
  timeout?: number
}

export async function executeExcelMacro(config: ExcelMacroConfig, variables: Record<string, string>): Promise<string> {
  const resolvedPath = resolveVariables(config.excelFilePath, variables)
  const macroName = config.macroName
  const timeout = config.timeout || 300000

  if (!await fs.pathExists(resolvedPath)) {
    throw new Error(`ไม่พบไฟล์ Excel: ${resolvedPath}`)
  }

  const vbsContent = `
Dim xlApp, xlBook
Set xlApp = CreateObject("Excel.Application")
xlApp.Visible = False
xlApp.DisplayAlerts = False
Set xlBook = xlApp.Workbooks.Open("${resolvedPath.replace(/\\/g, '\\\\')}")
xlApp.Run "${macroName}"
xlBook.Save
xlBook.Close
xlApp.Quit
Set xlBook = Nothing
Set xlApp = Nothing
`.trim()

  const tempVbsPath = path.join(os.tmpdir(), `excel_macro_${Date.now()}.vbs`)

  try {
    await fs.writeFile(tempVbsPath, vbsContent, 'utf-8')
    const { stdout, stderr } = await execAsync(`cscript.exe //Nologo "${tempVbsPath}"`, {
      timeout,
    })

    if (stderr && !stderr.includes('Microsoft')) {
      console.warn('Excel Macro stderr:', stderr)
    }

    return `รัน Excel Macro "${macroName}" สำเร็จ`
  } catch (error: any) {
    if (error.code === 'ETIMEDOUT' || error.killed) {
      throw new Error(`Excel Macro หมดเวลา (${timeout}ms)`)
    }
    throw new Error(`Excel Macro ล้มเหลว: ${error.message}`)
  } finally {
    try {
      await fs.remove(tempVbsPath)
    } catch {}
  }
}
