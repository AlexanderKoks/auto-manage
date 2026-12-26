import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * eBay OAuth (authorization code grant) for seller accounts, Sandbox and Production.
 * https://developer.ebay.com/api-docs/static/oauth-authorization-code-grant.html
 *
 * Pure helpers: no Payload, no env reads. Callers pass the app credentials and a secret,
 * so this file is unit-tested in tests/int/ebay-auth.int.spec.ts.
 */

export const EBAY_ENVS = ['production', 'sandbox'] as const
export type EbayEnv = (typeof EBAY_ENVS)[number]

export const EBAY_HOSTS: Record<EbayEnv, { auth: string; api: string; apiz: string; web: string }> = {
  production: { auth: 'https://auth.ebay.com', api: 'https://api.ebay.com', apiz: 'https://apiz.ebay.com', web: 'https://www.ebay.com' },
  sandbox: {
    auth: 'https://auth.sandbox.ebay.com',
    api: 'https://api.sandbox.ebay.com',
    apiz: 'https://apiz.sandbox.ebay.com',
    web: 'https://sandbox.ebay.com',
  },
}

/** Scopes asked from the seller: listings, business policies, orders, and their user name. */
export const EBAY_SCOPES = [
  'https://api.ebay.com/oauth/api_scope',
  'https://api.ebay.com/oauth/api_scope/sell.inventory',
  'https://api.ebay.com/oauth/api_scope/sell.account',
  'https://api.ebay.com/oauth/api_scope/sell.fulfillment',
  'https://api.ebay.com/oauth/api_scope/commerce.identity.readonly',
]

export type EbayApp = { clientId: string; clientSecret: string; ruName: string }

export const isEbayEnv = (v: unknown): v is EbayEnv => EBAY_ENVS.includes(v as EbayEnv)

// ---- state: signed, short-lived, ties the callback to the admin who started it ----

const b64url = (b: Buffer) => b.toString('base64url')
const STATE_TTL_MS = 15 * 60 * 1000

export function signState(payload: { env: EbayEnv; userId: string | number }, secret: string, now = Date.now()) {
  const body = b64url(Buffer.from(JSON.stringify({ ...payload, t: now, n: b64url(randomBytes(8)) })))
  const sig = b64url(createHmac('sha256', secret).update(body).digest())
  return `${body}.${sig}`
}

export function verifyState(state: string, secret: string, now = Date.now()): { env: EbayEnv; userId: string | number } | null {
  const [body, sig] = String(state ?? '').split('.')
  if (!body || !sig) return null
  const expected = createHmac('sha256', secret).update(body).digest()
  const given = Buffer.from(sig, 'base64url')
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString())
    if (!isEbayEnv(data.env) || typeof data.t !== 'number' || now - data.t > STATE_TTL_MS || data.t > now + 60_000) return null
    return { env: data.env, userId: data.userId }
  } catch {
    return null
  }
}

// ---- token encryption at rest (AES-256-GCM) ----

const keyFrom = (secret: string) => createHash('sha256').update(`ebay-token-v1:${secret}`).digest()

export function encryptToken(plain: string, secret: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', keyFrom(secret), iv)
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return ['v1', b64url(iv), b64url(cipher.getAuthTag()), b64url(data)].join('.')
}

export function decryptToken(enc: string, secret: string) {
  const [v, iv, tag, data] = String(enc ?? '').split('.')
  if (v !== 'v1' || !iv || !tag || !data) throw new Error('Unknown token format')
  const decipher = createDecipheriv('aes-256-gcm', keyFrom(secret), Buffer.from(iv, 'base64url'))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64url')), decipher.final()]).toString('utf8')
}

// ---- eBay calls ----

export function authorizeUrl(env: EbayEnv, app: EbayApp, state: string) {
  // Built by hand: eBay's docs encode spaces in scope as %20; URLSearchParams would write "+".
  const q = {
    client_id: app.clientId,
    redirect_uri: app.ruName, // eBay's "RuName", not a URL
    response_type: 'code',
    scope: EBAY_SCOPES.join(' '),
    state,
  }
  const query = Object.entries(q).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')
  return `${EBAY_HOSTS[env].auth}/oauth2/authorize?${query}`
}

export type EbayTokenResponse = {
  access_token: string
  expires_in: number
  refresh_token?: string
  refresh_token_expires_in?: number
}

async function tokenCall(env: EbayEnv, app: EbayApp, form: Record<string, string>, fetcher: typeof fetch) {
  const res = await fetcher(`${EBAY_HOSTS[env].api}/identity/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${app.clientId}:${app.clientSecret}`).toString('base64')}`,
    },
    body: new URLSearchParams(form).toString(),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`eBay token error ${res.status}: ${body.error_description ?? body.error ?? 'unknown'}`)
  return body as EbayTokenResponse
}

export const exchangeCode = (env: EbayEnv, app: EbayApp, code: string, fetcher: typeof fetch = fetch) =>
  tokenCall(env, app, { grant_type: 'authorization_code', code, redirect_uri: app.ruName }, fetcher)

export const refreshAccessToken = (env: EbayEnv, app: EbayApp, refreshToken: string, fetcher: typeof fetch = fetch) =>
  tokenCall(env, app, { grant_type: 'refresh_token', refresh_token: refreshToken, scope: EBAY_SCOPES.join(' ') }, fetcher)

/** eBay user name of the account that granted access (Identity API). */
export async function getEbayUser(env: EbayEnv, accessToken: string, fetcher: typeof fetch = fetch) {
  const res = await fetcher(`${EBAY_HOSTS[env].apiz}/commerce/identity/v1/user/`, { headers: { Authorization: `Bearer ${accessToken}` } })
  if (!res.ok) throw new Error(`eBay identity error ${res.status}`)
  const body = await res.json()
  return { userId: String(body.userId ?? ''), username: String(body.username ?? '') }
}
