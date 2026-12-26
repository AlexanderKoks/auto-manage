import { describe, expect, it } from 'vitest'
import { BAYS, buildGraph, kidsOf, nodeFromHash, parentOf, POINT_SERVICE, POINTS, route, SYMPTOMS, trail } from '@/components/service-shop/nodes'
import { getShopDict } from '@/i18n/shop'
import { LOCALES } from '@/i18n/config'
import { services } from '@/seed/services'

const all = Object.values(POINT_SERVICE)

describe('3D shop: path to a service', () => {
  it('every point opens a known service and sits in one bay', () => {
    const slugs = services.map((s) => s.slug)
    for (const p of POINTS) {
      expect(slugs).toContain(POINT_SERVICE[p])
      expect(BAYS).toContain(parentOf(p))
    }
    expect(new Set(all)).toEqual(new Set(slugs)) // every service of the seed can be reached in the shop
  })

  it('an unpublished service disappears, with its bay when nothing is left there', () => {
    const g = buildGraph(all.filter((s) => s !== 'body-work' && s !== 'brakes'))
    expect(g.bays).toEqual(['lift', 'hood'])
    expect(kidsOf(g, 'lift')).toEqual(['gearbox'])
    expect(nodeFromHash('#shop-brakes', g)).toBeNull()
    expect(buildGraph([]).bays).toEqual([])
  })

  it('a shortcut flies through the bay, not straight through the walls', () => {
    expect(route('shop', 'oil')).toEqual(['hood', 'oil'])
    expect(route('oil', 'brakes')).toEqual(['hood', 'shop', 'lift', 'brakes'])
    expect(route('oil', 'ac')).toEqual(['hood', 'ac'])
    expect(route('oil', 'hood')).toEqual(['hood'])
    expect(route('hood', 'shop')).toEqual(['shop'])
    expect(trail('oil')).toEqual(['shop', 'hood', 'oil'])
  })

  it('reads links like /services#shop-brakes and ignores other hashes', () => {
    const g = buildGraph(all)
    expect(nodeFromHash('#shop-brakes', g)).toBe('brakes')
    expect(nodeFromHash('#main', g)).toBeNull()
    expect(nodeFromHash('#shop-nothing', g)).toBeNull()
  })

  it('has every label in every language', () => {
    for (const l of LOCALES) {
      const t = getShopDict(l)
      for (const id of ['shop', ...BAYS, ...POINTS] as const) expect(t.nodes[id]).toBeTruthy()
      for (const id of SYMPTOMS) expect(t.symptoms[id]).toBeTruthy()
    }
  })
})
