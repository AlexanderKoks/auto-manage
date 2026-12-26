import type { Endpoint } from 'payload'
import { isAdmin } from '../access/roles'
import { env, ebayApp } from '../lib/env'
import { authorizeUrl, encryptToken, exchangeCode, getEbayUser, isEbayEnv, signState, verifyState } from '../lib/ebayAuth'

const back = (msg: string) =>
  Response.redirect(`${env.SITE_URL}/admin/collections/ebay-accounts?ebay=${encodeURIComponent(msg)}`, 302)

/** GET /api/ebay/connect?env=production|sandbox → eBay sign-in and consent page. Admins only. */
export const ebayConnect: Endpoint = {
  path: '/ebay/connect',
  method: 'get',
  handler: async (req) => {
    if (!isAdmin(req.user)) return Response.json({ error: 'Forbidden' }, { status: 403 })
    const target = req.searchParams.get('env') ?? 'production'
    if (!isEbayEnv(target)) return Response.json({ error: 'Unknown environment' }, { status: 400 })
    const app = ebayApp(target)
    if (!app) return back(`eBay ${target} keys are not set in the environment`)
    return Response.redirect(authorizeUrl(target, app, signState({ env: target, userId: req.user!.id }, env.PAYLOAD_SECRET)), 302)
  },
}

/**
 * GET /api/ebay/oauth/callback?code&state → the RuName's "accept URL" on developer.ebay.com points here.
 * Exchanges the code, saves the encrypted refresh token for that seller and environment, back to the list.
 *
 * No admin session is required here: the seller may press Agree in another browser or on a phone where
 * nobody is signed in to /admin. The signed state (HMAC with PAYLOAD_SECRET, 15 minutes) proves an admin
 * started this connection; a code alone, without our state, is refused.
 */
export const ebayOAuthCallback: Endpoint = {
  path: '/ebay/oauth/callback',
  method: 'get',
  handler: async (req) => {
    const q = req.searchParams
    const state = verifyState(q.get('state') ?? '', env.PAYLOAD_SECRET)
    if (!state) return back('Connection link expired (15 minutes) or was not started from /admin. Press Connect again.')
    const code = q.get('code')
    if (!code) return back('eBay did not grant access')
    const app = ebayApp(state.env)
    if (!app) return back(`eBay ${state.env} keys are not set in the environment`)
    try {
      const token = await exchangeCode(state.env, app, code)
      if (!token.refresh_token) return back('eBay returned no refresh token')
      const user = await getEbayUser(state.env, token.access_token)
      const now = Date.now()
      const data = {
        username: user.username,
        ebayUserId: user.userId,
        environment: state.env,
        status: 'connected' as const,
        refreshToken: encryptToken(token.refresh_token, env.PAYLOAD_SECRET),
        refreshTokenExpiresAt: new Date(now + (token.refresh_token_expires_in ?? 0) * 1000).toISOString(),
        connectedAt: new Date(now).toISOString(),
        connectedBy: Number(state.userId) || null,
      }
      const existing = await req.payload.find({
        collection: 'ebay-accounts',
        where: { and: [{ ebayUserId: { equals: user.userId } }, { environment: { equals: state.env } }] },
        limit: 1,
        overrideAccess: true,
      })
      if (existing.docs[0]) await req.payload.update({ collection: 'ebay-accounts', id: existing.docs[0].id, data, overrideAccess: true })
      else await req.payload.create({ collection: 'ebay-accounts', data, overrideAccess: true })
      return back(`Connected ${user.username} (${state.env})`)
    } catch (e) {
      req.payload.logger.error({ msg: 'eBay OAuth callback failed', err: (e as Error).message })
      return back('eBay connection failed. Try again; if it repeats, check the keys and RuName.')
    }
  },
}
