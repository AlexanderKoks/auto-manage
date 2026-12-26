/**
 * Everything in the shop is drawn in code: no downloaded models, no third-party art and no car brand.
 * Car space: x forward, y up, z sideways, metres.
 */
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

type P2 = [number, number]
type P3 = [number, number, number]
type Axis = 'x' | 'y' | 'z'
export type Mat = T.MeshStandardMaterial
export type Mesh = T.Mesh<T.BufferGeometry, T.Material>

export const RED = '#e1141c'
const std = (color: string, roughness = 0.6, metalness = 0.1, extra: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })
const paint = (color: string, metalness = 0.35) => new T.MeshPhysicalMaterial({ color, roughness: 0.38, metalness, clearcoat: 1, clearcoatRoughness: 0.08 })

export const makeMaterials = () => ({
  graphite: paint('#4d535e'),
  silver: paint('#8b919b'),
  primer: std('#d3d5d8', 0.7, 0),
  dark: std('#1d1f23', 0.7, 0.2),
  rubber: std('#1b1b1e', 0.88, 0),
  steel: std('#c3c7cd', 0.32, 0.85),
  iron: std('#8b8f96', 0.5, 0.6),
  alu: std('#dcdfe3', 0.3, 0.8),
  plastic: std('#34363c', 0.5, 0.1),
  wall: std('#676b74', 0.95, 0),
  floor: std('#6b6e75', 0.34, 0.1),
  chest: std('#4b4f58', 0.38, 0.4),
  white: std('#e4e5e7', 0.55, 0),
  booth: std('#cfd3d8', 0.8, 0),
  glass: new T.MeshPhysicalMaterial({ color: '#0d1118', roughness: 0.05, metalness: 0.2, clearcoat: 1 }),
  red: std('#c01018', 0.5, 0),
  lamp: new T.MeshBasicMaterial({ color: '#ffffff' }),
  oil: std('#d98f0b', 0.12, 0, { emissive: '#8a5200', emissiveIntensity: 0.6 }),
  cold: std('#59c2ff', 0.25, 0, { emissive: '#0f78c4', emissiveIntensity: 0.9 }),
})
export type Materials = ReturnType<typeof makeMaterials>

export function mesh(g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0): Mesh {
  const o = new T.Mesh(g, m)
  o.position.set(x, y, z)
  o.castShadow = o.receiveShadow = true
  return o
}
export const group = (...kids: T.Object3D[]) => new T.Group().add(...kids)
/** Box with soft edges. */
export function box(w: number, h: number, d: number, m: T.Material, x = 0, y = 0, z = 0) {
  const r = Math.min(0.03, Math.min(w, h, d) * 0.22)
  return mesh(new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
}
/** Sharp box for walls and floor. */
export function slabBox(w: number, h: number, d: number, m: T.Material, x: number, y: number, z: number) {
  const o = mesh(new T.BoxGeometry(w, h, d), m, x, y, z)
  o.castShadow = false
  return o
}
/** Cylinder with a small chamfer, so that its edge catches the light. */
export function cyl(r: number, h: number, m: T.Material, x = 0, y = 0, z = 0, axis: Axis = 'y', r2 = r, seg = 32) {
  const c = Math.min(r, r2, h) * 0.12
  const g = new T.LatheGeometry([[0, -h / 2], [r - c, -h / 2], [r, -h / 2 + c], [r2, h / 2 - c], [r2 - c, h / 2], [0, h / 2]].map(([a, b]) => new T.Vector2(a, b)), seg)
  const s = crease(g, 30)
  if (axis === 'x') s.rotateZ(-Math.PI / 2)
  if (axis === 'z') s.rotateX(Math.PI / 2)
  return mesh(s, m, x, y, z)
}
export const tube = (pts: P3[], r: number, m: T.Material) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 36, r, 12), m)

/**
 * Joins still meshes of the same material into one, so that a phone draws dozens of objects and not hundreds.
 * Everything in `keep` (and under it) stays separate: it moves or lights up on its own.
 */
export function bake(root: T.Object3D, keep: Set<T.Object3D>) {
  root.updateMatrixWorld(true)
  const toRoot = root.matrixWorld.clone().invert()
  const groups = new Map<string, Mesh[]>()
  const walk = (x: T.Object3D) => {
    if (x !== root && keep.has(x)) return
    const m = x as Mesh
    if (m.isMesh && !(x instanceof T.InstancedMesh) && !m.material.transparent && !(m.material as T.MeshBasicMaterial).map) {
      const key = `${m.material.uuid} ${m.castShadow}`
      groups.set(key, [...(groups.get(key) ?? []), m])
    }
    x.children.forEach(walk)
  }
  walk(root)
  for (const list of groups.values()) {
    if (list.length < 2 || list.some((m) => m.children.length)) continue
    const parts = list.map((m) => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a)
      return g.applyMatrix4(new T.Matrix4().multiplyMatrices(toRoot, m.matrixWorld))
    })
    const one = mesh(mergeGeometries(parts), list[0].material)
    one.castShadow = list[0].castShadow
    list.forEach((m) => m.removeFromParent())
    parts.forEach((g) => g.dispose())
    root.add(one)
  }
}

/** Smooth shading, except across edges sharper than `deg`. */
function crease(src: T.BufferGeometry, deg: number) {
  const g = src.index ? src.toNonIndexed() : src
  const p = g.attributes.position
  const cos = Math.cos((deg * Math.PI) / 180)
  const faces: { n: T.Vector3; area: number }[] = []
  const at = new Map<string, number[]>()
  const keys: string[] = []
  const [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i)
    b.fromBufferAttribute(p, i + 1).sub(a)
    c.fromBufferAttribute(p, i + 2).sub(a)
    const n = b.clone().cross(c)
    const area = n.length()
    faces.push({ n: n.normalize(), area })
    for (let j = i; j < i + 3; j++) {
      const k = [p.getX(j), p.getY(j), p.getZ(j)].map((v) => Math.round(v * 2000)).join()
      keys.push(k)
      const list = at.get(k)
      if (list) list.push(i / 3)
      else at.set(k, [i / 3])
    }
  }
  const out = new Float32Array(p.count * 3)
  const s = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const me = faces[Math.floor(i / 3)].n
    s.set(0, 0, 0)
    for (const f of at.get(keys[i]) ?? []) if (faces[f].n.dot(me) > cos) s.addScaledVector(faces[f].n, faces[f].area)
    s.normalize().toArray(out, i * 3)
  }
  g.setAttribute('normal', new T.BufferAttribute(out, 3))
  return g
}

// ---- Car body ----
const W = 0.89 // half width
const AXLES: P2 = [1.38, -1.36]
const ARCH_R = 0.385
const HUB_Y = 0.33

/** Rounds the nose and tail in plan view and narrows the body, the same way for every panel, so the gaps stay even. */
function warp(x: number, y: number, z: number): P3 {
  const e = Math.max(0, Math.abs(x) - 1.25) / 1.05
  let k = 1 - 0.15 * e ** 2 - 0.05 * e ** 4
  if (y > 0.94) k *= 1 - 0.5 * (y - 0.94) - 0.25 * (y - 0.94) ** 2
  if (y < 0.55) k *= 1 - 0.16 * (0.55 - y)
  k *= 1 + 0.012 * Math.cos(Math.min(1, Math.abs(y - 0.66) / 0.3) * Math.PI) // a soft shoulder along the doors
  const f = Math.max(0, Math.min(1, (Math.abs(x) - 1.2) / 1.1))
  return [x - Math.sign(x) * 0.3 * f * f * Math.min(1.1, Math.abs(z) / W) ** 2.6, y, z * k]
}
/** Splits long triangles, so that flat panels can take the curve. */
function refine(src: T.BufferGeometry, max = 0.11) {
  const p = (src.index ? src.toNonIndexed() : src).attributes.position
  const todo: P3[][] = []
  for (let i = 0; i < p.count; i += 3) todo.push([0, 1, 2].map((j) => [p.getX(i + j), p.getY(i + j), p.getZ(i + j)] as P3))
  const d = (a: P3, b: P3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
  const out: number[] = []
  for (let t = todo.pop(); t; t = todo.pop()) {
    const l = [d(t[0], t[1]), d(t[1], t[2]), d(t[2], t[0])]
    const m = l.indexOf(Math.max(...l))
    if (l[m] < max * max) {
      out.push(...t.flat())
      continue
    }
    const [a, b, c] = [t[m], t[(m + 1) % 3], t[(m + 2) % 3]]
    const h = a.map((v, i) => (v + b[i]) / 2) as P3
    todo.push([a, h, c], [h, b, c])
  }
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(out, 3))
}
/** A body panel: a side outline, extruded from z0 to z1 and bent with the body. */
const panels = new Map<string, T.BufferGeometry>() // the three cars share their panels
function panel(outline: P2[], z0: number, z1: number, m: T.Material, bevel = 0.03) {
  const key = JSON.stringify([outline, z0, z1, bevel])
  const done = panels.get(key)
  if (done) return mesh(done, m)
  const shape = new T.Shape(outline.map((p) => new T.Vector2(...p)))
  const g = new T.ExtrudeGeometry(shape, { depth: z1 - z0 - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4 })
  g.translate(0, 0, z0 + bevel)
  const r = refine(g)
  const p = r.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...warp(p.getX(i), p.getY(i), p.getZ(i)))
  const smoothed = crease(r, 34)
  panels.set(key, smoothed)
  return mesh(smoothed, m)
}
const curve = (pts: P2[], n = 24): P2[] => new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'centripetal').getPoints(n).map((p) => [p.x, p.y])
const archOf = (cx: number, low: number): P2[] =>
  Array.from({ length: 25 }, (_, i): P2 => [cx + ARCH_R * Math.cos(Math.PI * (1 - i / 24)), HUB_Y + ARCH_R * Math.sin(Math.PI * (1 - i / 24))]).filter((p) => p[1] > low)
const thick = (top: P2[], t: number): P2[] => [...top, ...[...top].reverse().map(([x, y]): P2 => [x, y - t])]
/** Thin dark gap between panels, on both sides. */
function gap(pts: P2[], m: T.Material) {
  const side = (s: number) => {
    const o = tube(pts.map(([x, y]) => warp(x, y, s * (W + 0.0005))), 0.0035, m)
    o.castShadow = false
    return o
  }
  return group(side(1), side(-1))
}

export function wheel(M: Materials) {
  const g = new T.Group()
  const lathe = (pts: P2[], m: T.Material) => mesh(new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 56).rotateX(Math.PI / 2), m)
  g.add(lathe([[0.215, -0.1], [0.3, -0.115], [0.324, -0.095], [0.331, -0.05], [0.332, 0.05], [0.324, 0.095], [0.3, 0.115], [0.215, 0.1]], M.rubber))
  const rim = lathe([[0.2, -0.1], [0.212, -0.02], [0.2, 0.08], [0.212, 0.1], [0.224, 0.112]], M.alu.clone())
  ;(rim.material as Mat).side = T.DoubleSide
  g.add(rim)
  for (let i = 0; i < 5; i++)
    for (const s of [-1, 1]) {
      const arm = new T.Group()
      arm.rotation.z = (i * Math.PI * 2) / 5 + s * 0.13
      const spoke = box(0.19, 0.026, 0.032, M.alu, 0.118, 0, 0.078)
      spoke.rotation.z = -s * 0.1
      arm.add(spoke)
      g.add(arm)
    }
  g.add(cyl(0.05, 0.05, M.alu, 0, 0, 0.08, 'z'))
  return g
}

export function brake(M: Materials) {
  const disc = group(cyl(0.17, 0.012, M.steel, 0, 0, 0.014, 'z', 0.17, 64), cyl(0.17, 0.012, M.steel, 0, 0, -0.014, 'z', 0.17, 64), cyl(0.155, 0.02, M.dark, 0, 0, 0, 'z'), cyl(0.075, 0.07, M.iron, 0, 0, 0.03, 'z'))
  for (let i = 0; i < 5; i++) disc.add(cyl(0.009, 0.05, M.alu, Math.cos(i * 0.4 * Math.PI) * 0.05, Math.sin(i * 0.4 * Math.PI) * 0.05, 0.08, 'z', 0.009, 12))
  const holes = new T.InstancedMesh(new T.CylinderGeometry(0.006, 0.006, 0.043, 10).rotateX(Math.PI / 2), M.dark, 30)
  for (let i = 0; i < 30; i++) {
    const a = (i * Math.PI) / 15
    const r = [0.1, 0.123, 0.146][i % 3]
    holes.setMatrixAt(i, new T.Matrix4().makeTranslation(Math.cos(a) * r, Math.sin(a) * r, 0))
  }
  disc.add(holes)
  const arc = (r0: number, r1: number, a: number) => {
    const s = new T.Shape()
    s.absarc(0, 0, r1, -a, a, false)
    s.absarc(0, 0, r0, a, -a, true)
    return s
  }
  const part = (s: T.Shape, depth: number, m: T.Material, z: number) => mesh(crease(new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 20 }), 30), m, 0, 0, z)
  const caliper = group(part(arc(0.1, 0.2, 0.52), 0.035, M.alu, 0.05), part(arc(0.1, 0.2, 0.52), 0.03, M.alu, -0.085), part(arc(0.184, 0.212, 0.42), 0.12, M.alu, -0.06))
  const padOut = group(part(arc(0.098, 0.17, 0.42), 0.008, M.iron, 0.036), part(arc(0.102, 0.166, 0.4), 0.012, M.dark, 0.022))
  const padIn = part(arc(0.1, 0.168, 0.42), 0.014, M.dark, -0.044)
  return { root: group(disc, caliper, padOut, padIn), disc, caliper, padOut, padIn }
}
export type Brake = ReturnType<typeof brake>

export function bottle(M: Materials) {
  const shape = [[0, 0], [0.052, 0], [0.06, 0.01], [0.06, 0.14], [0.055, 0.165], [0.03, 0.19], [0.018, 0.205], [0.018, 0.238], [0, 0.238]].map(([x, y]) => new T.Vector2(x, y))
  return group(mesh(crease(new T.LatheGeometry(shape, 40), 40), M.white), cyl(0.0612, 0.085, M.red, 0, 0.075, 0))
}

/** The engine bay: engine, its helpers, and the parts that the oil, A/C and engine points use. */
export function engine(M: Materials) {
  const g = new T.Group()
  g.add(box(0.5, 0.34, 0.42, M.iron, 1.5, 0.5, 0), box(0.53, 0.1, 0.32, M.alu, 1.5, 0.715, 0))
  for (const x of [1.27, 1.42, 1.58, 1.73]) for (const z of [-0.135, 0.135]) g.add(cyl(0.011, 0.014, M.steel, x, 0.769, z, 'y', 0.011, 6))
  const cover = group(box(0.46, 0.055, 0.24, M.plastic, 1.5, 0.79, 0))
  for (let i = 0; i < 4; i++) cover.add(box(0.05, 0.022, 0.2, M.chest, 1.33 + i * 0.075, 0.822, -0.008))
  g.add(cover)
  for (let i = 0; i < 4; i++) g.add(tube([[1.33 + i * 0.105, 0.7, -0.13], [1.33 + i * 0.105, 0.765, -0.25], [1.33 + i * 0.105, 0.68, -0.34]], 0.028, M.alu))
  g.add(cyl(0.058, 0.47, M.alu, 1.49, 0.67, -0.36, 'x'))
  const pulleys = ([[0.075, 0.42, 0], [0.05, 0.6, 0.1], [0.05, 0.62, -0.1]] as P3[]).map(([r, y, z]) => {
    const p = cyl(r, 0.035, M.steel, 1.785, y, z, 'x')
    p.add(box(0.042, r * 1.5, 0.012, M.dark), box(0.042, 0.012, r * 1.5, M.dark))
    g.add(p)
    return p
  })
  g.add(tube([[1.785, 0.345, 0], [1.785, 0.38, 0.07], [1.785, 0.6, 0.155], [1.785, 0.67, 0.09], [1.785, 0.675, -0.1], [1.785, 0.6, -0.155], [1.785, 0.38, -0.07], [1.785, 0.345, 0]], 0.008, M.rubber))
  // radiator, hoses, battery, tanks, air box
  g.add(box(0.035, 0.4, 1.0, M.dark, 1.99, 0.55, 0), box(0.045, 0.05, 1.0, M.alu, 1.985, 0.765, 0), cyl(0.03, 0.03, M.dark, 1.985, 0.8, -0.35))
  g.add(tube([[1.97, 0.7, 0.3], [1.86, 0.76, 0.26], [1.72, 0.74, 0.18]], 0.028, M.rubber), tube([[1.97, 0.42, -0.3], [1.88, 0.5, -0.24], [1.76, 0.5, -0.16]], 0.028, M.rubber))
  g.add(box(0.26, 0.2, 0.18, M.plastic, 1.16, 0.74, -0.47), cyl(0.014, 0.03, M.steel, 1.08, 0.855, -0.47), cyl(0.014, 0.03, M.steel, 1.24, 0.855, -0.47))
  g.add(box(0.16, 0.15, 0.14, M.white, 1.72, 0.72, -0.53), cyl(0.035, 0.03, M.dark, 1.72, 0.81, -0.53), box(0.13, 0.13, 0.13, M.white, 1.07, 0.74, 0.55), cyl(0.032, 0.03, M.dark, 1.07, 0.82, 0.55))
  g.add(box(0.2, 0.13, 0.2, M.plastic, 1.36, 0.7, 0.53), tube([[1.3, 0.74, 0.5], [1.22, 0.82, 0.36], [1.26, 0.765, 0.14]], 0.04, M.rubber))
  // oil: filler neck, cap, dipstick, filter
  g.add(cyl(0.036, 0.03, M.dark, 1.64, 0.825, 0.065), mesh(new T.TorusGeometry(0.036, 0.006, 10, 32).rotateX(Math.PI / 2), M.alu, 1.64, 0.842, 0.065))
  const cap = group(cyl(0.042, 0.035, M.alu, 0, 0, 0), box(0.075, 0.02, 0.018, M.dark, 0, 0.024, 0))
  cap.position.set(1.64, 0.85, 0.065)
  const oil = group(cap, tube([[1.36, 0.6, 0.23], [1.36, 0.8, 0.235], [1.36, 0.86, 0.24]], 0.006, M.steel), mesh(new T.TorusGeometry(0.022, 0.006, 10, 24), M.oil, 1.36, 0.885, 0.24), cyl(0.045, 0.1, M.white, 1.55, 0.5, 0.26, 'z'))
  const pour = bottle(M)
  pour.position.set(1.64, 1.12, 0.255)
  pour.rotation.x = -2.25
  const stream = cyl(0.011, 0.2, M.oil, 1.64, 0.94, 0.07, 'y', 0.007, 14)
  pour.visible = stream.visible = false
  oil.add(pour, stream)
  // A/C compressor and its lines
  const acPulley = cyl(0.07, 0.035, M.steel, 1.745, 0.61, 0.33, 'x')
  acPulley.add(box(0.042, 0.11, 0.014, M.dark), box(0.042, 0.014, 0.11, M.dark))
  const acLines = [tube([[1.6, 0.68, 0.33], [1.55, 0.8, 0.4], [1.3, 0.82, 0.42], [1.0, 0.8, 0.36]], 0.014, M.alu), tube([[1.66, 0.68, 0.35], [1.7, 0.82, 0.4], [1.86, 0.8, 0.42], [1.97, 0.66, 0.4]], 0.014, M.alu)]
  const ac = group(cyl(0.075, 0.2, M.alu, 1.62, 0.61, 0.33, 'x'), cyl(0.079, 0.02, M.iron, 1.58, 0.61, 0.33, 'x'), cyl(0.06, 0.05, M.iron, 1.5, 0.61, 0.33, 'x'), acPulley, ...acLines)
  g.add(oil, ac)
  return { root: g, cover, pulleys, cap, oil, pour, stream, ac, acPulley, acLines }
}

export type CarOptions = { paint: T.Material; nose?: T.Material; fender?: T.Material; hood?: number; engine?: boolean; lights?: boolean; openWheel?: boolean }

export function car(M: Materials, o: CarOptions) {
  const g = new T.Group()
  const body = o.paint
  const hoodLine = curve([[0.93, 0.985], [1.35, 0.95], [1.75, 0.885], [2.06, 0.79]], 14)
  const tail: P2[] = [[-2.1, 1.0], [-2.2, 0.95], [-2.27, 0.8], [-2.3, 0.55], [-2.27, 0.36], [-2.12, 0.27]]
  g.add(panel([[0.93, 0.24], [0.93, 0.985], ...curve([[0.93, 0.985], [-0.3, 1.0], [-1.5, 1.045], [-1.9, 1.035], [-2.1, 1.0]], 20).slice(1, -1), ...tail, [AXLES[1] - ARCH_R, 0.27], ...archOf(AXLES[1], 0.27), [AXLES[1] + ARCH_R, 0.24]], -W, W, body, 0.045))
  const fender: P2[] = [[0.95, 0.24], [AXLES[0] - ARCH_R, 0.24], ...archOf(AXLES[0], 0.26), [AXLES[0] + ARCH_R, 0.25], [2.0, 0.25], [2.06, 0.3], [2.06, 0.785], ...[...hoodLine].reverse().slice(1).filter((p) => p[0] > 0.97), [0.95, 0.984]]
  const fm = o.fender ?? body
  const fenderL = panel(fender, W - 0.17, W, fm)
  const fenderR = panel(fender, -W, -W + 0.17, fm)
  const face = curve([[2.05, 0.79], [2.19, 0.72], [2.28, 0.6], [2.31, 0.45], [2.26, 0.3], [2.17, 0.235]], 60)
  const bumper = group(panel([[2.05, 0.24], ...face.filter((_, i) => i % 4 === 0)], -W, W, o.nose ?? body))
  g.add(fenderL, fenderR, bumper)

  // Lights and grille follow the curved nose. lo/hi: height range at the inner and the outer end.
  const noseX = (y: number) => {
    const i = face.findIndex((p) => p[1] <= y)
    if (i < 1) return 2.17
    const [a, b] = [face[i - 1], face[i]]
    return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])
  }
  const patch = (z0: number, z1: number, inner: P2, outer: P2, m: T.Material, off = 0.006) => {
    const p = new T.PlaneGeometry(1, 1, 16, 6)
    const a = p.attributes.position
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i) + 0.5
      const lo = inner[0] + (outer[0] - inner[0]) * u
      const hi = inner[1] + (outer[1] - inner[1]) * u
      const y = lo + (hi - lo) * (a.getY(i) + 0.5)
      const q = warp(noseX(y), y, z0 + (z1 - z0) * u)
      a.setXYZ(i, q[0] + off, q[1], q[2])
    }
    p.computeVertexNormals()
    const two = m.clone()
    two.side = T.DoubleSide
    const x = mesh(p, two)
    x.castShadow = false
    bumper.add(x)
  }
  patch(-0.34, 0.34, [0.47, 0.66], [0.47, 0.66], M.dark)
  for (let i = 0; i < 5; i++) patch(-0.32, 0.32, [0.495 + i * 0.034, 0.503 + i * 0.034], [0.495 + i * 0.034, 0.503 + i * 0.034], M.alu, 0.012)
  patch(-0.6, 0.6, [0.29, 0.38], [0.29, 0.38], M.dark)
  for (const s of [1, -1]) {
    patch(s * 0.42, s * 0.84, [0.6, 0.675], [0.625, 0.735], M.glass)
    patch(s * 0.44, s * 0.83, [0.607, 0.622], [0.635, 0.652], o.lights ? M.lamp : M.alu, 0.012)
    patch(s * 0.68, s * 0.83, [0.33, 0.39], [0.32, 0.41], M.dark)
  }

  // hood, hinged at the cowl
  const lid = panel(thick(hoodLine, 0.03), -W + 0.175, W - 0.175, body, 0.008)
  lid.position.set(-0.95, -0.985, 0)
  const hood = group(lid)
  hood.position.set(0.95, 0.985, 0)
  hood.rotation.z = o.hood ?? 0
  g.add(hood)
  if (o.hood) g.add(tube([[1.75, 0.82, -0.62], [1.55, 1.33, -0.6]], 0.007, M.steel))

  // cabin: glass, roof, pillars
  g.add(panel(curve([[1.0, 0.95], [0.62, 1.17], [0.22, 1.375], [-0.35, 1.425], [-0.95, 1.37], [-1.45, 1.18], [-1.78, 1.03]], 30), -W + 0.075, W - 0.075, M.glass))
  g.add(panel(thick(curve([[0.27, 1.375], [-0.3, 1.438], [-0.98, 1.385]], 14), 0.035), -W + 0.05, W - 0.05, body, 0.012))
  const pillars: [P2, P2, number][] = [[[0.9, 0.98], [0.2, 1.39], 0.06], [[-0.42, 0.99], [-0.4, 1.42], 0.07], [[-1.75, 1.03], [-1.02, 1.385], 0.13]]
  for (const [a, b, w] of pillars) {
    const out: P2[] = [b, [b[0] + w, b[1]], [a[0] + w, a[1]], a]
    g.add(panel(out, W - 0.1, W - 0.05, body, 0.01), panel(out, -W + 0.05, -W + 0.1, body, 0.01))
  }
  // door gaps, handles, mirrors, tail lights
  g.add(gap([[-0.36, 0.28], [-0.36, 0.6], [-0.36, 0.97]], M.dark), gap([[-0.97, 0.55], [-1.02, 0.75], [-1.13, 0.98]], M.dark))
  for (const s of [1, -1]) {
    for (const x of [0.05, -0.85]) g.add(box(0.16, 0.022, 0.028, M.alu, x, 0.86, s * (W + 0.004)))
    const mirror = mesh(new T.SphereGeometry(1, 24, 16), body, 0.7, 1.04, s * (W + 0.05))
    mirror.scale.set(0.055, 0.058, 0.1)
    g.add(mirror, box(0.03, 0.03, 0.12, M.dark, 0.71, 0.99, s * (W - 0.03)))
    g.add(box(0.06, 0.08, 0.34, M.glass, -2.17, 0.82, s * 0.52))
  }
  g.add(box(2.6, 0.05, 1.2, M.dark, -0.4, 0.27, 0), box(1.1, 0.04, 1.1, M.dark, 1.5, 0.28, 0))
  let openBrake: Brake | null = null
  const sameBrake = brake(M).root
  const sameWheel = wheel(M)
  for (const [i, x] of AXLES.entries())
    for (const s of [1, -1]) {
      const c = new T.Group()
      c.position.set(x, HUB_Y, s * 0.74)
      if (s < 0) c.rotation.y = Math.PI
      const open = o.openWheel && i === 0 && s === 1
      if (open) openBrake = brake(M)
      const b = openBrake && open ? openBrake.root : sameBrake.clone()
      b.position.z = -0.02
      c.add(b)
      if (!open) {
        const w = sameWheel.clone()
        w.position.z = 0.03
        c.add(w)
      }
      g.add(c)
    }
  const eng = o.engine ? engine(M) : null
  if (eng) g.add(eng.root)
  return { root: g, fenderL, fenderR, bumper, openBrake, engine: eng }
}

/** Gearbox with the bottom of the engine and the drive shaft, seen from below. */
export function gearbox(M: Materials) {
  const g = group(cyl(0.12, 0.2, M.alu, 0.82, 0.16, 0, 'x', 0.19), cyl(0.09, 0.46, M.alu, 0.5, 0.16, 0, 'x', 0.125), cyl(0.07, 0.22, M.iron, 0.18, 0.16, 0, 'x'), box(0.4, 0.07, 0.3, M.iron, 0.52, 0.04, 0))
  for (let i = 0; i < 5; i++) g.add(cyl(0.134 - i * 0.006, 0.016, M.steel, 0.66 - i * 0.08, 0.16, 0, 'x'))
  for (const x of [0.38, 0.52, 0.66]) for (const z of [-0.12, 0.12]) g.add(cyl(0.011, 0.016, M.steel, x, 0.002, z, 'y', 0.011, 6))
  const shaft = group(cyl(0.032, 1.35, M.steel, 0, 0, 0, 'x'), box(0.09, 0.085, 0.085, M.iron, 0.58, 0, 0), box(0.09, 0.085, 0.085, M.iron, -0.6, 0, 0))
  shaft.position.set(-0.6, 0.17, 0)
  g.add(shaft, box(0.52, 0.3, 0.4, M.iron, 1.19, 0.2, 0), box(0.46, 0.1, 0.32, M.alu, 1.19, 0.02, 0), cyl(0.055, 0.12, M.white, 1.36, 0.1, 0.26, 'z'))
  return { root: g, shaft }
}

export function lift(M: Materials) {
  const g = new T.Group()
  for (const s of [1, -1]) {
    g.add(box(0.34, 3.3, 0.28, M.chest, 0, 1.65, s * 1.5), box(0.6, 0.04, 0.5, M.iron, 0, 0.02, s * 1.5), box(0.24, 0.5, 0.3, M.steel, 0, 1.62, s * 1.38), box(0.2, 0.3, 0.06, M.plastic, 0.1, 1.2, s * 1.68))
    for (const d of [1, -1]) {
      const arm = box(1.0, 0.09, 0.11, M.steel, d * 0.5, 1.62, s * 1.07)
      arm.rotation.y = d * s * 0.62
      g.add(arm, cyl(0.07, 0.12, M.rubber, d * 0.88, 1.71, s * 0.74))
    }
  }
  return g.add(box(0.2, 0.16, 3.2, M.chest, 0, 3.36, 0))
}

export function toolChest(M: Materials, w: number, h: number, drawers: number) {
  const g = group(box(w, h, 0.5, M.chest, 0, h / 2 + 0.1, 0), box(w + 0.04, 0.04, 0.54, M.plastic, 0, h + 0.12, 0))
  const step = h / drawers
  for (let i = 0; i < drawers; i++) g.add(box(w - 0.08, step - 0.03, 0.03, M.iron, 0, 0.1 + step * (i + 0.5), 0.25), box(w - 0.24, 0.022, 0.03, M.alu, 0, 0.1 + step * (i + 0.8), 0.278))
  for (const x of [-1, 1]) for (const z of [-0.17, 0.17]) g.add(cyl(0.05, 0.04, M.rubber, x * (w / 2 - 0.1), 0.05, z, 'x'))
  return g
}

export function sprayGun(M: Materials) {
  return group(cyl(0.024, 0.17, M.alu, 0, 0, 0, 'x'), box(0.032, 0.14, 0.028, M.alu, -0.05, -0.07, 0), cyl(0.04, 0.1, M.plastic, 0, 0.075, 0, 'y', 0.05), cyl(0.016, 0.03, M.steel, 0.1, 0, 0, 'x', 0.01))
}
