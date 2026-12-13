import 'server-only'
import { env } from './env'

/**
 * Outgoing SMS. Real sending (Twilio) is enabled only after A2P 10DLC registration;
 * until then messages are logged.
 */
export async function sendSms(to: string, body: string): Promise<void> {
  if (env.SMS_PROVIDER === 'twilio') {
    // Phase: after 10DLC approval. Intentionally not implemented in the pilot.
    console.warn('[sms] twilio provider selected but not implemented yet')
  }
  console.info(`[sms:console] to=${to} body="${body}"`)
}
