import { z } from 'zod'

/**
 * Single source of runtime configuration.
 * Everything that differs between pilot, production and any future host lives here,
 * so moving hosts = changing environment variables, not code.
 */
const schema = z.object({
  // Public URL of the site, no trailing slash. Drives canonical URLs, sitemap, emails, OAuth later.
  SITE_URL: z.string().url().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1),
  PAYLOAD_SECRET: z.string().min(16),
  // "test" = the test site (staging branch, own database): noindex + "Test site" bar, also in the admin.
  // "pilot" = the main site before launch: noindex + pilot banner. "production" = open to customers and indexable.
  SITE_STAGE: z.enum(['test', 'pilot', 'production']).default('pilot'),

  // S3-compatible storage (Cloudflare R2 in the pilot and production). Empty = local disk (dev only).
  S3_BUCKET: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default('auto'),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),

  // Notifications. Empty = log to console (pilot without own domain).
  EMAIL_PROVIDER: z.enum(['console', 'resend']).default('console'),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default('Mila Auto <no-reply@example.com>'),
  NOTIFY_EMAIL: z.string().optional(),
  SMS_PROVIDER: z.enum(['console', 'twilio']).default('console'),

  // Bot protection. Empty = disabled (honeypot + rate limit still active).
  TURNSTILE_SECRET_KEY: z.string().optional(),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().optional(),

  // eBay API. Verification token for Marketplace Account Deletion (32-80 chars: letters, digits, _ and -),
  // entered both here and on developer.ebay.com → Alerts & Notifications. Empty = endpoint answers 400.
  EBAY_VERIFICATION_TOKEN: z
    .string()
    .regex(/^[A-Za-z0-9_-]{32,80}$/, '32-80 characters: letters, digits, _ and -')
    .optional(),
  // eBay app keys (developer.ebay.com → Application Keysets) and RuName (User Tokens → eBay Redirect URL).
  // Empty = that environment cannot be connected.
  EBAY_CLIENT_ID: z.string().optional(),
  EBAY_CLIENT_SECRET: z.string().optional(),
  EBAY_RU_NAME: z.string().optional(),
  EBAY_SANDBOX_CLIENT_ID: z.string().optional(),
  EBAY_SANDBOX_CLIENT_SECRET: z.string().optional(),
  EBAY_SANDBOX_RU_NAME: z.string().optional(),
})

const parsed = schema.safeParse(process.env)

if (!parsed.success) {
  // Fail fast with a readable list instead of a vague runtime error later.
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n')
  throw new Error(`Invalid environment configuration:\n${issues}\nSee .env.example`)
}

export const env = {
  ...parsed.data,
  SITE_URL: parsed.data.SITE_URL.replace(/\/$/, ''),
  isTest: parsed.data.SITE_STAGE === 'test',
  isPilot: parsed.data.SITE_STAGE === 'pilot',
  isIndexable: parsed.data.SITE_STAGE === 'production',
  hasS3: Boolean(parsed.data.S3_BUCKET && parsed.data.S3_ACCESS_KEY_ID),
}

/** App credentials for one eBay environment, or null when any of them is missing. */
export const ebayApp = (target: 'production' | 'sandbox') => {
  const [clientId, clientSecret, ruName] =
    target === 'production'
      ? [env.EBAY_CLIENT_ID, env.EBAY_CLIENT_SECRET, env.EBAY_RU_NAME]
      : [env.EBAY_SANDBOX_CLIENT_ID, env.EBAY_SANDBOX_CLIENT_SECRET, env.EBAY_SANDBOX_RU_NAME]
  return clientId && clientSecret && ruName ? { clientId, clientSecret, ruName } : null
}
