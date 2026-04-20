import nodemailer from 'nodemailer'
import { resolveVariables } from '@/lib/variables/resolver'

export interface SendEmailConfig {
  smtpHost: string
  smtpPort: number
  smtpSecure?: boolean
  smtpUser: string
  smtpPass: string
  from: string
  to: string
  cc?: string
  bcc?: string
  subject: string
  body: string
  attachments?: Array<{ path: string }>
}

export async function executeSendEmail(config: SendEmailConfig, variables: Record<string, string>): Promise<string> {
  const resolvedTo = resolveVariables(config.to, variables)
  const resolvedSubject = resolveVariables(config.subject, variables)
  const resolvedBody = resolveVariables(config.body, variables)
  const resolvedFrom = resolveVariables(config.from, variables)

  const transporter = nodemailer.createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.smtpSecure ?? false,
    auth: {
      user: config.smtpUser,
      pass: config.smtpPass,
    },
  })

  const attachments = config.attachments
    ?.map((att) => ({
      path: resolveVariables(att.path, variables),
    }))
    .filter((att) => att.path)

  const mailOptions: nodemailer.SendMailOptions = {
    from: resolvedFrom,
    to: resolvedTo,
    cc: config.cc ? resolveVariables(config.cc, variables) : undefined,
    bcc: config.bcc ? resolveVariables(config.bcc, variables) : undefined,
    subject: resolvedSubject,
    html: resolvedBody,
    attachments: attachments?.length ? attachments : undefined,
  }

  const info = await transporter.sendMail(mailOptions)
  return `ส่งอีเมลสำเร็จ (Message ID: ${info.messageId})`
}
