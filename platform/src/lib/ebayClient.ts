import type { Payload } from 'payload'
import { env, ebayApp } from './env'
import { decryptToken, EBAY_HOSTS, refreshAccessToken, type EbayEnv } from './ebayAuth'
import { EBAY_POLICIES, ebayShippingFor, type EbayPart } from './ebay'
import {
  buildInventoryItem,
  buildOffer,
  checkForPublish,
  EBAY_LOCATION_KEY,
  EBAY_MARKETPLACE,
  ebayErrorText,
  policyNamesFor,
  type PolicyIds,
} from './ebayListing'

/** An error whose message is safe to show to staff (eBay's own words, no tokens). */
export class EbayApiError extends Error {
  readonly ebay = true // marker instead of instanceof: Payload's API and page bundles can hold two copies of a class
}

export type EbayAccountDoc = { id: number | string; environment: EbayEnv; username?: string | null; refreshToken?: string | null }

// Access tokens live 2 hours; keep them per account in memory (one serverless instance may serve several clicks).
const tokens = new Map<string, { token: string; until: number }>()

async function accessToken(payload: Payload, account: EbayAccountDoc) {
  const key = `${account.environment}:${account.id}`
  const hit = tokens.get(key)
  if (hit && hit.until > Date.now()) return hit.token
  const app = ebayApp(account.environment)
  if (!app) throw new EbayApiError(`eBay ${account.environment} keys are not set in the environment.`)
  if (!account.refreshToken) throw new EbayApiError('This eBay account has no saved access. Connect it again.')
  try {
    const res = await refreshAccessToken(account.environment, app, decryptToken(account.refreshToken, env.PAYLOAD_SECRET))
    tokens.set(key, { token: res.access_token, until: Date.now() + (res.expires_in - 300) * 1000 })
    return res.access_token
  } catch (err) {
    await payload.update({ collection: 'ebay-accounts', id: account.id, data: { status: 'needs-reconnect' }, overrideAccess: true })
    throw new EbayApiError(`eBay refused the saved access for ${account.username ?? 'this account'}: connect it again. (${(err as Error).message})`)
  }
}

type Call = (method: string, path: string, body?: unknown) => Promise<{ status: number; body: Record<string, unknown> }>

async function client(payload: Payload, account: EbayAccountDoc): Promise<Call> {
  const token = await accessToken(payload, account)
  const base = EBAY_HOSTS[account.environment].api
  return async (method, path, body) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Language': 'en-US',
        'Accept-Language': 'en-US',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await res.text()
    const json = text ? (JSON.parse(text) as Record<string, unknown>) : {}
    return { status: res.status, body: json }
  }
}

const ok = (r: { status: number; body: unknown }) => {
  if (r.status >= 400) throw new EbayApiError(ebayErrorText(r.status, r.body))
  return r.body
}

type Address = { street?: string | null; city?: string | null; region?: string | null; zip?: string | null }

/** Our warehouse in the seller's account: created once, from Company settings → address. */
async function ensureLocation(call: Call, address: Address) {
  const found = await call('GET', `/sell/inventory/v1/location/${EBAY_LOCATION_KEY}`)
  if (found.status === 200) return
  if (!address.zip || !address.city || !address.region)
    throw new EbayApiError('Fill in the address (city, state, ZIP) in Company settings: eBay needs the location the parts ship from.')
  ok(
    await call('POST', `/sell/inventory/v1/location/${EBAY_LOCATION_KEY}`, {
      location: {
        address: { addressLine1: address.street ?? undefined, city: address.city, stateOrProvince: address.region, postalCode: address.zip, country: 'US' },
      },
      locationTypes: ['WAREHOUSE'],
      name: 'Main warehouse',
      merchantLocationStatus: 'ENABLED',
    }),
  )
}

const POLICY_KINDS = [
  { kind: 'fulfillment', path: 'fulfillment_policy', list: 'fulfillmentPolicies', id: 'fulfillmentPolicyId' },
  { kind: 'payment', path: 'payment_policy', list: 'paymentPolicies', id: 'paymentPolicyId' },
  { kind: 'return', path: 'return_policy', list: 'returnPolicies', id: 'returnPolicyId' },
] as const

/** Business policies of the seller by name, per kind. */
async function policiesByName(call: Call) {
  const out = {} as Record<(typeof POLICY_KINDS)[number]['kind'], Map<string, string>>
  for (const k of POLICY_KINDS) {
    const body = ok(await call('GET', `/sell/account/v1/${k.path}?marketplace_id=${EBAY_MARKETPLACE}`)) as Record<string, { name: string }[]>
    out[k.kind] = new Map((body[k.list] ?? []).map((p) => [p.name, String((p as Record<string, unknown>)[k.id])]))
  }
  return out
}

async function policyIdsFor(call: Call, part: EbayPart): Promise<PolicyIds> {
  const shipping = ebayShippingFor(part)!
  const names = policyNamesFor(shipping)
  const all = await policiesByName(call)
  const missing: string[] = []
  const pick = (kind: keyof typeof names) => all[kind].get(names[kind]) ?? (missing.push(`"${names[kind]}"`), '')
  const ids = { fulfillmentPolicyId: pick('fulfillment'), paymentPolicyId: pick('payment'), returnPolicyId: pick('return') }
  if (missing.length)
    throw new EbayApiError(`Business policy ${missing.join(', ')} is not in this eBay account. Create it in Seller Hub with exactly this name.`)
  return ids
}

/**
 * Sandbox only: test sellers start without business policies, so create ours with the same names.
 * Simplified on purpose (free USPS Priority, 30 days buyer-paid returns): they only make publishing testable.
 */
export async function setupSandboxPolicies(payload: Payload, account: EbayAccountDoc) {
  if (account.environment !== 'sandbox') throw new EbayApiError('Policies are created by hand in the live eBay account.')
  const call = await client(payload, account)
  await call('POST', '/sell/account/v1/program/opt_in', { programType: 'SELLING_POLICY_MANAGEMENT' }) // already opted in = error, fine
  const have = await policiesByName(call)
  const base = { marketplaceId: EBAY_MARKETPLACE, categoryTypes: [{ name: 'ALL_EXCLUDING_MOTORS_VEHICLES' }] }
  const created: string[] = []
  const create = async (path: string, name: string, body: object) => {
    ok(await call('POST', `/sell/account/v1/${path}`, { ...base, name, ...body }))
    created.push(name)
  }
  for (const name of Object.values(EBAY_POLICIES.shipping))
    if (!have.fulfillment.has(name))
      await create('fulfillment_policy', name, {
        handlingTime: { value: 2, unit: 'DAY' },
        shippingOptions: [
          {
            optionType: 'DOMESTIC',
            costType: 'FLAT_RATE',
            shippingServices: [
              { shippingCarrierCode: 'USPS', shippingServiceCode: 'USPSPriority', shippingCost: { value: '0.00', currency: 'USD' }, freeShipping: true },
            ],
          },
        ],
      })
  for (const [name, immediatePay] of [
    [EBAY_POLICIES.payment.standard, true],
    [EBAY_POLICIES.payment.pickup, false],
  ] as const)
    if (!have.payment.has(name)) await create('payment_policy', name, { immediatePay })
  if (!have.return.has(EBAY_POLICIES.returns))
    await create('return_policy', EBAY_POLICIES.returns, {
      returnsAccepted: true,
      returnPeriod: { value: 30, unit: 'DAY' },
      returnShippingCostPayer: 'BUYER',
    })
  return created
}

export type PublishResult = { offerId: string; listingId: string; url: string; revised: boolean }

/**
 * Creates or updates the inventory item and its offer, then publishes it. Publishing again revises the live
 * listing (eBay applies offer and item updates to a published offer). Safe to repeat after a failure: an offer
 * left from an earlier try is found by SKU and reused.
 */
export async function publishPart(
  payload: Payload,
  account: EbayAccountDoc,
  part: EbayPart & { ebayOfferId?: string | null; ebayListingId?: string | null },
  opts: { photoUrl: (id: number | string) => string; address: Address },
): Promise<PublishResult> {
  const reasons = checkForPublish(part)
  if (reasons.length) throw new EbayApiError(`Not ready for eBay: ${reasons.join(', ')}.`)
  const call = await client(payload, account)
  await ensureLocation(call, opts.address)
  const policies = await policyIdsFor(call, part)
  const sku = encodeURIComponent(part.sku)
  ok(await call('PUT', `/sell/inventory/v1/inventory_item/${sku}`, buildInventoryItem(part, opts.photoUrl)))

  const offer = buildOffer(part, policies)
  let offerId = part.ebayOfferId || ''
  let listingId = ''
  if (!offerId) {
    const found = await call('GET', `/sell/inventory/v1/offer?sku=${sku}&marketplace_id=${EBAY_MARKETPLACE}`)
    const first = (found.status === 200 ? (found.body.offers as { offerId: string; listing?: { listingId?: string } }[]) : [])?.[0]
    if (first) {
      offerId = first.offerId
      listingId = first.listing?.listingId ?? ''
    }
  }
  if (offerId) ok(await call('PUT', `/sell/inventory/v1/offer/${offerId}`, offer))
  else offerId = String((ok(await call('POST', '/sell/inventory/v1/offer', offer)) as { offerId: string }).offerId)

  const current = ok(await call('GET', `/sell/inventory/v1/offer/${offerId}`)) as { status?: string; listing?: { listingId?: string } }
  const revised = current.status === 'PUBLISHED'
  if (revised) listingId = current.listing?.listingId ?? listingId
  else listingId = String((ok(await call('POST', `/sell/inventory/v1/offer/${offerId}/publish`)) as { listingId: string }).listingId)
  return { offerId, listingId, url: `${EBAY_HOSTS[account.environment].web}/itm/${listingId}`, revised }
}

/** Ends the listing; the offer stays and can be published again later. */
export async function endPart(payload: Payload, account: EbayAccountDoc, offerId: string) {
  const call = await client(payload, account)
  ok(await call('POST', `/sell/inventory/v1/offer/${offerId}/withdraw`))
}
