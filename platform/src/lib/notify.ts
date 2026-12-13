import 'server-only'
import { env } from './env'
import { sendEmail } from './email'

/** Staff notification about a new booking or lead. Never includes more personal data than needed. */
export async function notifyStaff(kind: 'booking' | 'lead', summary: string, adminPath: string) {
  if (!env.NOTIFY_EMAIL) {
    console.info(`[notify] new ${kind}: ${summary}`)
    return
  }
  await sendEmail({
    to: env.NOTIFY_EMAIL,
    subject: `New ${kind}: ${summary}`,
    text: `${summary}\n\nOpen in admin: ${env.SITE_URL}${adminPath}`,
  })
}
