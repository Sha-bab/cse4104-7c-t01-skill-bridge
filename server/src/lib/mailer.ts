import nodemailer, { Transporter } from 'nodemailer'
import { env } from '../config/env'
import { AppError } from '../utils/errors'

let transporter: Transporter | null = null

function getSmtpTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  }
  return transporter
}

// Priority: SMTP (e.g. Gmail App Password) -> Resend -> console log (development).
export async function sendMail(opts: { to: string; subject: string; text: string }) {
  if (env.SMTP_USER && env.SMTP_PASS) {
    try {
      await getSmtpTransporter().sendMail({
        from: env.EMAIL_FROM || env.SMTP_USER,
        to: opts.to,
        subject: opts.subject,
        text: opts.text,
      })
      return
    } catch (err) {
      console.error('[MAILER SMTP ERROR]', err)
      throw new AppError(502, 'EMAIL_FAILED', 'Could not send email. Try again later.')
    }
  }
  if (!env.RESEND_API_KEY) {
    console.log(`\n[DEV EMAIL] to: ${opts.to}\nsubject: ${opts.subject}\n${opts.text}\n`)
    return
  }
  const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: opts.to,
      subject: opts.subject,
      html: `<p>${escapeHtml(opts.text)}</p>`,
    }),
  })
  if (!res.ok) throw new AppError(502, 'EMAIL_FAILED', 'Could not send email. Try again later.')
}
