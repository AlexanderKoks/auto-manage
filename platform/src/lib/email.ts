import 'server-only'
import { env } from './env'

type Mail = { to: string; subject: string; text: string }

/**
 * One entry point for outgoing email. Swap the provider with EMAIL_PROVIDER;
 * callers never know which service sends it.
 * Pilot default is "console": without an own domain we cannot send to customers reliably.
 */
export async function sendEmail(mail: Mail): Promise<void> {
  if (env.EMAIL_PROVIDER === 'resend' && env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [mail.to], subject: mail.subject, text: mail.text }),
    })
    if (!res.ok) console.error('[email] resend failed', res.status, await res.text())
    return
  }
  console.info(`[email:console] to=${mail.to} subject="${mail.subject}"\n${mail.text}`)
}
