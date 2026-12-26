/**
 * Inventory API payloads for one part: the inventory item (what is sold) and the offer (how it is sold).
 * https://developer.ebay.com/api-docs/sell/static/inventory/publishing-offers.html
 *
 * Pure functions only, reusing the checks and texts of the CSV export (./ebay), so a part gets the same
 * title, description, category, item specifics and shipping policy whichever way it goes to eBay.
 * Unit-tested in tests/int/ebay-listing.int.spec.ts.
 */

import {
  buildEbayDescription,
  checkEbayPart,
  EBAY_POLICIES,
  ebayItemSpecifics,
  ebayShippingFor,
  guessEbayCategory,
  type EbayPart,
  type EbayShipping,
} from './ebay'

/**
 * Marketplace of the offers and of the business policies we look up. Motors parts categories are on the US
 * site; whether eBay wants EBAY_US or EBAY_MOTORS_US here is not confirmed yet: check it on the first Sandbox
 * publish and change only this constant.
 */
export const EBAY_MARKETPLACE = 'EBAY_US'

/** Our warehouse in the seller's eBay account (Inventory API "inventory location"). */
export const EBAY_LOCATION_KEY = 'mila-dallas'

/** Condition enums of the Inventory API for our conditions (condition ids 1000, 2500, 3000, 7000). */
export const INVENTORY_CONDITIONS: Record<string, string> = {
  New: 'NEW',
  Remanufactured: 'SELLER_REFURBISHED',
  Used: 'USED_EXCELLENT',
  'For parts': 'FOR_PARTS_OR_NOT_WORKING',
}

const MAX_PHOTOS = 24

/** Names of item specifics, in the order ebayItemSpecifics returns them. */
const ASPECT_NAMES = ['Brand', 'Manufacturer Part Number', 'OE/OEM Part Number', 'Interchange Part Number', 'Placement on Vehicle']

/** "Front|Left" from the CSV helper → ["Front", "Left"]; empty values are left out. */
export const inventoryAspects = (p: EbayPart) => {
  const aspects: Record<string, string[]> = {}
  ebayItemSpecifics(p).forEach((value, i) => {
    const values = String(value).split('|').map((v) => v.trim()).filter(Boolean)
    if (values.length) aspects[ASPECT_NAMES[i]] = values
  })
  return aspects
}

export type PolicyIds = { fulfillmentPolicyId: string; paymentPolicyId: string; returnPolicyId: string }

/** Policy names a part needs, as they are named in the seller's account (see EBAY_POLICIES). */
export const policyNamesFor = (shipping: EbayShipping) => ({
  fulfillment: EBAY_POLICIES.shipping[shipping],
  payment: shipping === 'pickup' ? EBAY_POLICIES.payment.pickup : EBAY_POLICIES.payment.standard,
  return: EBAY_POLICIES.returns,
})

/** Why the part cannot go to eBay (same rules as the CSV), or an empty list. */
export const checkForPublish = (p: EbayPart) => {
  const reasons = checkEbayPart(p)
  if (!reasons.length && !ebayShippingFor(p)) reasons.push('no eBay shipping (set it, or the packed size)')
  return reasons
}

/** Body of PUT /sell/inventory/v1/inventory_item/{sku}. */
export function buildInventoryItem(p: EbayPart, photoUrl: (id: number | string) => string) {
  const shipping = ebayShippingFor(p)
  const pack = [p.packageWeight, p.packageLength, p.packageWidth, p.packageHeight]
  const hasPack = shipping !== 'pickup' && pack.every((n) => typeof n === 'number' && n > 0)
  const [l, w, h] = hasPack ? [p.packageLength!, p.packageWidth!, p.packageHeight!].sort((a, b) => b - a) : []
  return {
    availability: { shipToLocationAvailability: { quantity: p.quantity ?? 1 } },
    condition: INVENTORY_CONDITIONS[p.condition ?? 'Used'] ?? INVENTORY_CONDITIONS.Used,
    product: {
      title: p.title ?? '',
      description: buildEbayDescription(p),
      aspects: inventoryAspects(p),
      imageUrls: p.photoIds.slice(0, MAX_PHOTOS).map(photoUrl),
    },
    ...(hasPack && {
      packageWeightAndSize: {
        dimensions: { length: Math.ceil(l), width: Math.ceil(w), height: Math.ceil(h), unit: 'INCH' },
        weight: { value: Math.ceil(p.packageWeight! * 16) / 16, unit: 'POUND' },
      },
    }),
  }
}

/** Body of POST /offer (create) or PUT /offer/{offerId} (replace; a published offer revises the live listing). */
export function buildOffer(p: EbayPart, policies: PolicyIds) {
  return {
    sku: p.sku,
    marketplaceId: EBAY_MARKETPLACE,
    format: 'FIXED_PRICE',
    availableQuantity: p.quantity ?? 1,
    categoryId: String(p.ebayCategoryId ?? guessEbayCategory(p.partName) ?? ''),
    listingDescription: buildEbayDescription(p),
    listingDuration: 'GTC',
    listingPolicies: policies,
    merchantLocationKey: EBAY_LOCATION_KEY,
    pricingSummary: { price: { value: (p.price ?? 0).toFixed(2), currency: 'USD' } },
  }
}

/** eBay error body → one readable line ("Invalid category. (25005)"). */
export function ebayErrorText(status: number, body: unknown) {
  const errors = (body as { errors?: { message?: string; longMessage?: string; errorId?: number; parameters?: { value?: string }[] }[] })?.errors
  if (!errors?.length) return `eBay error ${status}`
  return errors
    .map((e) => [e.longMessage || e.message, e.parameters?.map((x) => x.value).filter(Boolean).join(', '), e.errorId && `(${e.errorId})`].filter(Boolean).join(' '))
    .join('; ')
}
