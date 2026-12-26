import { createHash } from 'node:crypto'
import type { Endpoint } from 'payload'
import { env } from '../lib/env'

/**
 * eBay Marketplace Account Deletion notifications, required before eBay enables Production API keys.
 * https://developer.ebay.com/marketplace-account-deletion
 *
 * GET  ?challenge_code=… → { challengeResponse: sha256(challengeCode + verificationToken + endpoint) } (hex)
 * POST notification       → 200. We keep no data about eBay users (buyers or other sellers), so there is
 *                           nothing to delete; the notification id is logged for the audit trail only.
 */
export const EBAY_DELETION_PATH = '/ebay/account-deletion'

export const ebayChallengeResponse = (challengeCode: string, token: string, endpointUrl: string) =>
  createHash('sha256').update(challengeCode).update(token).update(endpointUrl).digest('hex')

export const ebayDeletionEndpointUrl = () => `${env.SITE_URL}/api${EBAY_DELETION_PATH}`

export const ebayAccountDeletionChallenge: Endpoint = {
  path: EBAY_DELETION_PATH,
  method: 'get',
  handler: async (req) => {
    const code = req.searchParams.get('challenge_code')
    const token = env.EBAY_VERIFICATION_TOKEN
    if (!code || !token) return Response.json({ error: 'Not configured' }, { status: 400 })
    return Response.json({ challengeResponse: ebayChallengeResponse(code, token, ebayDeletionEndpointUrl()) })
  },
}

export const ebayAccountDeletionNotice: Endpoint = {
  path: EBAY_DELETION_PATH,
  method: 'post',
  handler: async (req) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- eBay notification body
    const body: any = await req.json?.().catch(() => null)
    req.payload.logger.info({ msg: 'eBay account deletion notice', notificationId: body?.notification?.notificationId })
    return new Response(null, { status: 200 })
  },
}
