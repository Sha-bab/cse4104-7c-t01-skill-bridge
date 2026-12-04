import { env } from '../config/env'
import { AppError } from '../utils/errors'

// Without RESEND_API_KEY the email is printed to the server console (development).
export async function sendMail(opts: { to: string; subject: string; text: string }) {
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
