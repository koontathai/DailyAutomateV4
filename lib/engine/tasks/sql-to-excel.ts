import mssql from 'mssql'
import ExcelJS from 'exceljs'
import fs from 'fs-extra'
import path from 'path'
import { resolveVariables } from '@/lib/variables/resolver'

export interface SqlToExcelConfig {
  server: string
  port?: number
  database: string
  user: string
  password: string
  encrypt?: boolean
  trustCert?: boolean
  query: string
  outputPath: string
  sheetName?: string
}

export async function executeSqlToExcel(config: SqlToExcelConfig, variables: Record<string, string>): Promise<string> {
  const resolvedQuery = resolveVariables(config.query, variables)
  const resolvedOutputPath = resolveVariables(config.outputPath, variables)
  const sheetName = config.sheetName || 'Data'

  const pool = await mssql.connect({
    server: config.server,
    port: config.port || 1433,
    database: config.database,
    user: config.user,
    password: config.password,
    options: {
      encrypt: config.encrypt ?? false,
      trustServerCertificate: config.trustCert ?? true,
    },
  })

  try {
    const result = await pool.request().query(resolvedQuery)
    const workbook = new ExcelJS.Workbook()
    const worksheet = workbook.addWorksheet(sheetName)

    if (result.recordset.length > 0) {
      const columns = Object.keys(result.recordset[0])
      worksheet.addRow(columns)
      const headerRow = worksheet.getRow(1)
      headerRow.eachCell((cell) => {
        cell.font = { bold: true }
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFD9E2F3' },
        }
      })

      for (const row of result.recordset) {
        worksheet.addRow(columns.map((col) => row[col]))
      }
    }

    const dir = path.dirname(resolvedOutputPath)
    await fs.ensureDir(dir)
    await workbook.xlsx.writeFile(resolvedOutputPath)

    return `ดึงข้อมูล ${result.recordset.length} แถว และบันทึกไปยัง ${resolvedOutputPath}`
  } finally {
    await pool.close()
  }
}
