/**
 * The path through the 3D shop: shop → bay → service point. Data only, no three.js here.
 *
 * To add a service to the scene:
 *  1. add a point below with the service slug, and put it into the `kids` of a bay;
 *  2. add its label to src/i18n/shop.ts (EN, ES, RU);
 *  3. give it an object, a camera and a pin in scene.ts.
 * A service that is not in the scene still shows in the list under it.
 */
export const BAYS = ['lift', 'hood', 'booth'] as const
export const POINTS = ['oil', 'ac', 'engine', 'scan', 'brakes', 'gearbox', 'paint', 'bumper'] as const
export type BayId = (typeof BAYS)[number]
export type PointId = (typeof POINTS)[number]
export type NodeId = 'shop' | BayId | PointId

export const BAY_POINTS: Record<BayId, PointId[]> = {
  lift: ['brakes', 'gearbox'],
  hood: ['oil', 'ac', 'engine', 'scan'],
  booth: ['paint', 'bumper'],
}

/** Which service (slug in the admin) each point opens. */
export const POINT_SERVICE: Record<PointId, string> = {
  oil: 'oil-change',
  ac: 'ac-repair',
  engine: 'engine-transmission',
  scan: 'diagnostics',
  brakes: 'brakes',
  gearbox: 'engine-transmission',
  paint: 'body-work',
  bumper: 'body-work',
}

/** "What do you notice" shortcuts, in the order they are shown. */
export const SYMPTOMS: PointId[] = ['oil', 'brakes', 'ac', 'scan', 'gearbox', 'paint']

export const isPoint = (id: NodeId): id is PointId => (POINTS as readonly string[]).includes(id)

export type Graph = { bays: BayId[]; points: Record<BayId, PointId[]> }

/** Leaves only what can be opened: unpublished services lose their points, and a bay with no points is not clickable. */
export function buildGraph(slugs: Iterable<string>): Graph {
  const have = new Set(slugs)
  const points = Object.fromEntries(BAYS.map((b) => [b, BAY_POINTS[b].filter((p) => have.has(POINT_SERVICE[p]))])) as Graph['points']
  return { bays: BAYS.filter((b) => points[b].length > 0), points }
}

export const kidsOf = (g: Graph, id: NodeId): NodeId[] => (id === 'shop' ? g.bays : isPoint(id) ? [] : g.points[id])

export function parentOf(id: NodeId): NodeId | null {
  if (id === 'shop') return null
  if (!isPoint(id)) return 'shop'
  return BAYS.find((b) => BAY_POINTS[b].includes(id)) ?? 'shop'
}

/** shop → bay → point */
export function trail(id: NodeId): NodeId[] {
  const up = parentOf(id)
  return up ? [...trail(up), id] : [id]
}

/** Stops the camera makes on the way, so that a shortcut still shows where the service is in the shop. */
export function route(from: NodeId, to: NodeId): NodeId[] {
  if (from === to) return [to]
  const a = trail(from)
  const b = trail(to)
  let i = 0
  while (a[i] && a[i] === b[i]) i++
  const meet = a.length > i && b.length > i ? [a[i - 1]] : []
  const stops = [...a.slice(i, -1).reverse(), ...meet, ...b.slice(i)]
  return stops.length ? stops : [to]
}

/** URL hash of a point, e.g. /services#shop-brakes (for ads and messages). */
export const hashOf = (id: NodeId) => `#shop-${id}`
export function nodeFromHash(hash: string, g: Graph): NodeId | null {
  const id = hash.replace(/^#shop-/, '')
  if (id === hash) return null
  return [...g.bays, ...g.bays.flatMap((b) => g.points[b])].find((x) => x === id) ?? null
}
