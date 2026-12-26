import { describe, expect, it } from 'vitest'
import { authorizeUrl, decryptToken, encryptToken, exchangeCode, signState, verifyState } from '@/lib/ebayAuth'

const secret = 'test-secret-0123456789'
const app = { clientId: 'App-ID', clientSecret: 'Cert-ID', ruName: 'Mila-RuName' }

describe('eBay OAuth state', () => {
  it('round-trips and rejects tampering, another secret and old states', () => {
    const now = Date.UTC(2026, 11, 26)
    const s = signState({ env: 'sandbox', userId: 7 }, secret, now)
    expect(verifyState(s, secret, now + 1000)).toEqual({ env: 'sandbox', userId: 7 })
    expect(verifyState(s + 'x', secret, now)).toBeNull()
    expect(verifyState(s, 'other-secret-0123456789', now)).toBeNull()
    expect(verifyState(s, secret, now + 16 * 60 * 1000)).toBeNull()
    expect(verifyState('garbage', secret, now)).toBeNull()
  })
})

describe('eBay token encryption', () => {
  it('decrypts what it encrypts and never stores the plain token', () => {
    const enc = encryptToken('v^1.1#i^1#refresh', secret)
    expect(enc).not.toContain('refresh')
    expect(decryptToken(enc, secret)).toBe('v^1.1#i^1#refresh')
    expect(() => decryptToken(enc, 'other-secret-0123456789')).toThrow()
  })
})

describe('eBay authorize URL and code exchange', () => {
  it('builds the sandbox consent URL with the RuName and scopes', () => {
    const u = new URL(authorizeUrl('sandbox', app, 'st'))
    expect(u.origin).toBe('https://auth.sandbox.ebay.com')
    expect(u.searchParams.get('redirect_uri')).toBe('Mila-RuName')
    expect(u.searchParams.get('scope')).toContain('sell.inventory')
    expect(u.searchParams.get('state')).toBe('st')
    expect(u.search).toContain('api_scope%20https') // spaces as %20, not +
  })

  it('posts the code with Basic auth to the token endpoint', async () => {
    let seen: { url: string; init: RequestInit } | null = null
    const fake = (async (url: string, init: RequestInit) => {
      seen = { url, init }
      return new Response(JSON.stringify({ access_token: 'a', expires_in: 7200, refresh_token: 'r' }), { status: 200 })
    }) as unknown as typeof fetch
    const t = await exchangeCode('production', app, 'c0de', fake)
    expect(t.refresh_token).toBe('r')
    expect(seen!.url).toBe('https://api.ebay.com/identity/v1/oauth2/token')
    expect((seen!.init.headers as Record<string, string>).Authorization).toBe(`Basic ${Buffer.from('App-ID:Cert-ID').toString('base64')}`)
    expect(String(seen!.init.body)).toContain('grant_type=authorization_code')
    expect(String(seen!.init.body)).toContain('redirect_uri=Mila-RuName')
  })
})
