/**
 * The 3D shop: room, bays, cameras and what moves at each service. Plain three.js, knows nothing about React or texts.
 * Loaded only when the section comes into view (see ServiceShop.tsx).
 */
import * as T from 'three'
import { isPoint, kidsOf, route, type BayId, type Graph, type NodeId, type PointId } from './nodes'
import * as K from './models'

type P3 = [number, number, number]
export type Pin = { id: NodeId; x: number; y: number }
export type Inset = { right: number; bottom: number }
export type ShopOptions = {
  canvas: HTMLCanvasElement
  graph: Graph
  /** CSS font-family for the text painted on the wall and on the scanner */
  font: string
  still: boolean
  onHover: (id: NodeId | null) => void
  onPick: (id: NodeId) => void
  /** Screen position of every clickable point; empty while the camera flies */
  onPins: (pins: Pin[]) => void
  onReady: () => void
}
export type Shop = ReturnType<typeof createShop>

const NARROW = 700
const vec = (p: P3) => new T.Vector3(...p)
const smooth = (x: number) => T.MathUtils.smoothstep(x, 0, 1)

export function createShop(o: ShopOptions) {
  const { canvas, graph, still } = o
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false // only when something moves
  const scene = new T.Scene()
  scene.background = new T.Color('#0b0b0d')
  scene.fog = new T.Fog('#0b0b0d', 16, 32)
  const camera = new T.PerspectiveCamera(38, 1, 0.05, 50)
  const M = K.makeMaterials()
  const { box, cyl, group, slabBox, tube } = K
  const at = <O extends T.Object3D>(x: O, px: number, py: number, pz: number, ry = 0) => {
    x.position.set(px, py, pz)
    x.rotation.y = ry
    return x
  }

  // ---- Light ----
  {
    // reflections: a dark room with long ceiling lamps
    const room = new T.Scene()
    room.background = new T.Color('#101115')
    const lamp = (w: number, h: number, x: number, y: number, z: number, power: number) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(power, power, power), side: T.DoubleSide }))
      m.position.set(x, y, z)
      m.lookAt(0, 0, 0)
      room.add(m)
    }
    for (const z of [0, 5, -5]) lamp(9, 0.8, 0, z ? 5 : 6, z, z ? 7 : 11)
    for (const x of [-8, 8]) lamp(1.2, 5, x, 2, 3, 3.5)
    lamp(12, 1.5, 0, 1.2, 9, 0.9)
    const pmrem = new T.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(room, 0.03).texture
    scene.environmentIntensity = 0.62
    pmrem.dispose()
  }
  scene.add(new T.HemisphereLight('#e6ecf7', '#4a4440', 0.45))
  const spot = (x: number, z: number, tx: number, power: number, color: string) => {
    const l = new T.SpotLight(color, power, 18, 0.74, 0.75, 1.3)
    l.position.set(x, 5.3, z)
    l.target.position.set(tx, 0.5, 0)
    l.castShadow = true
    l.shadow.mapSize.set(1024, 1024)
    l.shadow.bias = -0.0005
    l.shadow.normalBias = 0.02
    l.shadow.radius = 4
    scene.add(l, l.target)
  }
  spot(-5, 4.2, -4.9, 30, '#fff1df')
  spot(0.8, 4.4, 0, 34, '#fff1df')
  spot(4.5, 4.2, 5.05, 20, '#eef5ff')

  // ---- Room ----
  scene.add(slabBox(22, 0.1, 14, M.floor, 0, -0.05, 1), slabBox(22, 5.6, 0.1, M.wall, 0, 2.8, -4), slabBox(0.1, 5.6, 14, M.wall, -9.2, 2.8, 1), slabBox(0.1, 5.6, 14, M.wall, 9.2, 2.8, 1))
  scene.add(slabBox(22, 1.15, 0.03, M.chest, 0, 0.57, -3.94), slabBox(22, 0.05, 0.04, M.red, 0, 1.17, -3.93))
  for (const x of [-7.2, -3.4, 0, 3.4, 7.2]) scene.add(box(0.16, 0.3, 9, M.dark, x, 4.95, 0.4))
  scene.add(tube([[-9, 4.5, -3.8], [0, 4.5, -3.8], [9, 4.5, -3.8]], 0.05, M.iron), tube([[-9, 4.36, -3.8], [0, 4.36, -3.8], [9, 4.36, -3.8]], 0.03, M.red))
  for (const x of [-5, 0, 5])
    for (const z of [-1.6, 1.6]) {
      const tubeLamp = box(2.6, 0.05, 0.16, M.lamp, x, 4.6, z)
      tubeLamp.castShadow = false
      scene.add(tubeLamp, box(2.7, 0.07, 0.26, M.dark, x, 4.66, z))
    }

  // text painted on walls and floor; drawn again when the web font arrives
  const redraw: (() => void)[] = []
  const canvasTexture = (w: number, h: number) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    return { ctx: c.getContext('2d') as CanvasRenderingContext2D, map }
  }
  const sign = (parts: [string, string][], w: number, h: number, px: number) => {
    const { ctx, map } = canvasTexture(1024, Math.round((1024 * h) / w))
    const draw = () => {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      ctx.font = `700 ${px}px ${o.font}`
      ctx.textBaseline = 'middle'
      let x = (ctx.canvas.width - parts.reduce((s, p) => s + ctx.measureText(p[0]).width, 0)) / 2
      for (const [text, color] of parts) {
        ctx.fillStyle = color
        ctx.fillText(text, x, ctx.canvas.height / 2)
        x += ctx.measureText(text).width
      }
      map.needsUpdate = true
    }
    draw()
    redraw.push(draw)
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true }))
    scene.add(m)
    return m
  }
  at(sign([['MILA ', '#ffffff'], ['AUTO', '#f01e27']], 4.4, 1, 200), 0, 3.3, -3.92)
  const lines = {} as Record<BayId, T.MeshBasicMaterial>
  for (const [id, x, n] of [['lift', -5, '1'], ['hood', 0, '2'], ['booth', 5, '3']] as [BayId, number, string][]) {
    const m = (lines[id] = new T.MeshBasicMaterial({ color: '#9b9da3' }))
    const g = new T.Group()
    for (const [w, d, px, pz] of [[0.07, 6.4, -2.35, 0], [0.07, 6.4, 2.35, 0], [4.77, 0.07, 0, 3.2]]) {
      const p = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m)
      p.position.set(px, 0.006, pz)
      g.add(p)
    }
    scene.add(at(g, x, 0, 0.3))
    const s = sign([[n, '#9b9da3']], 0.7, 0.7, 800)
    s.rotation.x = -Math.PI / 2
    s.position.set(x - 1.85, 0.008, 3.05)
  }
  // soft contact shadow on the floor
  const { ctx: blob, map: blobMap } = canvasTexture(128, 128)
  const fade = blob.createRadialGradient(64, 64, 8, 64, 64, 64)
  fade.addColorStop(0, 'rgba(0,0,0,.75)')
  fade.addColorStop(1, 'rgba(0,0,0,0)')
  blob.fillStyle = fade
  blob.fillRect(0, 0, 128, 128)
  const contact = (x: number, z: number, w: number, d: number, ry: number) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: blobMap, transparent: true, depthWrite: false }))
    scene.add(at(m, x, 0.004, z, ry))
  }

  // ---- Things along the walls ----
  scene.add(at(K.toolChest(M, 1.5, 0.95, 5), -2.7, 0, -3.5), at(K.toolChest(M, 1.1, 1.25, 6), 2.55, 0, -3.5))
  const rackWheel = K.wheel(M)
  const putWheel = (x: number, y: number, z: number, rx = 0, ry = 0) => {
    const w = rackWheel.clone()
    w.position.set(x, y, z)
    w.rotation.set(rx, ry, 0)
    scene.add(w)
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) putWheel(-8 + i * 0.74, 2.05 + j * 0.78, -3.65)
  for (const y of [1.66, 2.44]) scene.add(box(3.1, 0.05, 0.4, M.steel, -6.9, y, -3.72))
  for (let i = 0; i < 3; i++) putWheel(-2.5, 0.12 + i * 0.23, 2.2, Math.PI / 2)
  putWheel(-3.1, 0.34, 1.3, -0.2, 0.5)
  contact(-2.5, 2.2, 1.1, 1.1, 0)
  const drum = (x: number, z: number, m: T.Material) => scene.add(cyl(0.29, 0.86, m, x, 0.43, z), cyl(0.3, 0.03, m, x, 0.3, z), cyl(0.3, 0.03, m, x, 0.6, z))
  drum(2.2, -2.45, M.iron)
  drum(1.55, -3.0, M.chest)
  scene.add(box(1.5, 0.9, 0.03, M.dark, -2.72, 2.1, -3.945))
  for (let i = 0; i < 7; i++) scene.add(box(0.035, 0.3 + i * 0.035, 0.02, M.alu, -3.2 + i * 0.16, 2.1, -3.92), cyl(0.045, 0.02, M.alu, -3.2 + i * 0.16, 2.27 + i * 0.018, -3.92, 'z'))

  // ---- Bay 1: on the lift ----
  const face = -Math.PI / 2
  const liftCar = K.car(M, { paint: M.silver, openWheel: true })
  liftCar.root.position.y = 1.52
  const gear = K.gearbox(M)
  gear.root.position.y = 0.02
  liftCar.root.add(gear.root, tube([[1.4, 0.2, -0.3], [0.6, 0.17, -0.36], [-0.8, 0.17, -0.36], [-1.9, 0.2, -0.4], [-2.35, 0.24, -0.5]], 0.032, M.steel), cyl(0.11, 0.5, M.steel, -1.75, 0.2, -0.45, 'x'))
  const workLamp = new T.PointLight('#ffefd8', 5, 2, 1.4) // reaches the gearbox, not the floor
  workLamp.position.set(1.5, -0.3, 1.25)
  liftCar.root.add(workLamp)
  const liftBay = at(group(liftCar.root, K.lift(M)), -5, 0, 0.1, face + 0.46)
  const brakes = liftCar.openBrake as K.Brake

  // ---- Bay 2: hood open, with the scanner ----
  const hoodCar = K.car(M, { paint: M.graphite, hood: 1.02, engine: true, lights: true })
  const eng = hoodCar.engine as NonNullable<typeof hoodCar.engine>
  at(hoodCar.root, 0, 0, -0.2, face + 0.42)
  contact(0, -0.2, 6, 3.2, face + 0.42)
  const { ctx: scr, map: scrMap } = canvasTexture(512, 320)
  const glass = new T.Mesh(new T.PlaneGeometry(0.51, 0.32), new T.MeshBasicMaterial({ map: scrMap, toneMapped: false }))
  glass.position.z = 0.02
  const tablet = group(box(0.56, 0.37, 0.036, M.dark), glass)
  tablet.position.set(0, 1.13, 0.02)
  tablet.rotation.x = -0.28
  const cart = at(group(K.toolChest(M, 0.62, 0.78, 3), tablet, box(0.05, 0.2, 0.05, M.steel, 0, 0.97, -0.06)), 1.95, 0, 1.75, -0.3)
  contact(1.95, 1.75, 1.2, 1, 0)
  const cable = tube([[1.75, 1.0, 1.75], [1.45, 0.5, 1.6], [1.25, 0.7, 1.2], [0.95, 1.0, 0.75]], 0.012, M.rubber)
  const hoodBay = group(hoodCar.root, cart, cable)

  // ---- Bay 3: paint booth ----
  const fresh = K.makeMaterials().primer // the panel that gets painted: own copy, its colour changes
  const boothCar = K.car(M, { paint: M.primer, fender: fresh })
  const spray = K.sprayGun(M)
  spray.rotation.y = -Math.PI / 2
  const mist = new T.Mesh(new T.ConeGeometry(0.1, 0.3, 28, 1, true).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff3a42', transparent: true, opacity: 0.25, depthWrite: false, side: T.DoubleSide }))
  mist.position.set(1.4, 0.72, -1.04)
  mist.visible = false
  boothCar.root.add(spray, mist)
  const boothBay = at(new T.Group(), 5.05, 0, 0)
  boothBay.add(slabBox(4.6, 3.3, 0.08, M.booth, 0, 1.65, -2.9), slabBox(0.08, 3.3, 5.2, M.booth, 2.3, 1.65, -0.3), slabBox(4.68, 0.1, 5.2, M.booth, 0, 3.32, -0.3), box(4.75, 0.16, 0.12, M.chest, 0, 3.3, 2.32))
  for (const x of [-1.5, 0, 1.5]) {
    const l = box(0.7, 2.3, 0.03, M.lamp, x, 1.7, -2.84)
    l.castShadow = false
    boothBay.add(l, box(0.83, 2.42, 0.02, M.iron, x, 1.7, -2.855))
  }
  boothBay.add(at(boothCar.root, -0.05, 0, 0.1, face - 0.5))
  contact(5, 0.1, 6, 3.2, face - 0.5)
  scene.add(liftBay, hoodBay, boothBay)

  // ---- What belongs to which node ----
  const objects: Record<Exclude<NodeId, 'shop'>, T.Object3D[]> = {
    lift: [liftBay], hood: [hoodBay], booth: [boothBay],
    oil: [eng.oil], ac: [eng.ac], engine: [eng.cover], scan: [cart, cable],
    brakes: [brakes.root], gearbox: [gear.root], paint: [boothCar.fenderL, boothCar.fenderR, spray], bumper: [boothCar.bumper],
  }
  const owner = new Map<T.Object3D, NodeId>()
  for (const [id, list] of Object.entries(objects)) for (const x of list) owner.set(x, id as NodeId)

  // parts that move on their own, then the static rest of every bay and of the room
  const moving = [brakes.disc, brakes.caliper, brakes.padOut, brakes.padIn, gear.shaft, eng.cap, eng.pour, eng.stream, eng.acPulley, ...eng.acLines, ...eng.pulleys, spray, mist]
  const keep = new Set<T.Object3D>([...owner.keys(), ...moving])
  for (const x of keep) K.bake(x, keep)
  K.bake(scene, keep)

  /** Camera and its target, in the space of an object, so that they move together with it. */
  const shots: Record<NodeId, [T.Object3D, P3, P3]> = {
    shop: [scene, [0, 2.6, 12.4], [0, 1.72, 0]],
    lift: [liftCar.root, [3.7, -0.62, 2.5], [0.75, 0.22, 0.1]],
    hood: [hoodCar.root, [4.15, 2.05, 1.0], [1.4, 0.74, -0.32]],
    booth: [boothCar.root, [4.7, 1.35, -2.7], [0.75, 0.62, -0.1]],
    oil: [hoodCar.root, [2.45, 1.5, 0.62], [1.6, 0.91, 0.13]],
    ac: [hoodCar.root, [2.25, 1.38, 0.92], [1.62, 0.66, 0.3]],
    engine: [hoodCar.root, [2.75, 1.72, -0.35], [1.5, 0.68, 0]],
    scan: [cart, [0.35, 1.55, 1.75], [0, 1.02, 0]],
    brakes: [liftCar.root, [2.15, 0.5, 1.95], [1.38, 0.33, 0.74]],
    gearbox: [liftCar.root, [1.75, -0.95, 1.4], [0.55, 0.12, 0]],
    paint: [boothCar.root, [2.7, 1.05, -2.6], [1.25, 0.6, -0.85]],
    bumper: [boothCar.root, [4.35, 0.95, -1.3], [2.2, 0.48, -0.1]],
  }
  const pinAt: Record<Exclude<NodeId, 'shop'>, [T.Object3D, P3]> = {
    lift: [liftCar.root, [1.2, 0.95, 0.4]], hood: [hoodCar.root, [1.6, 1.0, 0]], booth: [boothCar.root, [1.4, 0.95, -0.3]],
    oil: [hoodCar.root, [1.64, 0.88, 0.065]], ac: [hoodCar.root, [1.62, 0.62, 0.4]], engine: [hoodCar.root, [1.42, 0.83, -0.06]], scan: [cart, [0, 1.2, 0]],
    brakes: [liftCar.root, [1.38, 0.36, 0.84]], gearbox: [liftCar.root, [0.5, 0.1, 0]], paint: [boothCar.root, [1.35, 0.74, -0.9]], bumper: [boothCar.root, [2.25, 0.42, 0.1]],
  }
  scene.updateMatrixWorld(true)

  // ---- State ----
  type Pose = { eye: T.Vector3; aim: T.Vector3 }
  let node: NodeId = 'shop'
  let hovered: NodeId | null = null
  let size = { w: 1, h: 1 }
  let pan = 0
  let flight: { eye: T.CatmullRomCurve3; aim: T.CatmullRomCurve3; end: Pose; start: number; time: number } | null = null
  let arrived = 0
  let shift = { x: 0, y: 0 }
  let shiftTo = { x: 0, y: 0 }
  const mouse = { x: 0, y: 0 }
  const sway = { x: 0, y: 0 }
  let dirty = true
  let ready = false
  const narrow = () => size.w < NARROW
  const pose = (id: NodeId): Pose => {
    const [obj, eye, aim] = shots[id]
    const p = { eye: obj.localToWorld(vec(eye)), aim: obj.localToWorld(vec(aim)) }
    const a = size.w / size.h
    // step back on tall screens, so that the subject still fits
    const back = id === 'shop' ? (narrow() ? 1 : Math.max(0.93, 1.72 / a)) : Math.max(1, Math.min(1.75, 1.15 / a))
    p.eye.sub(p.aim).multiplyScalar(back).add(p.aim)
    p.eye.y = Math.max(0.3, p.eye.y) // never under the floor
    if (id === 'shop' && narrow()) p.eye.x = p.aim.x = pan
    return p
  }
  const now = pose('shop')
  const settle = () => {
    const p = pose(node)
    now.eye.copy(p.eye)
    now.aim.copy(p.aim)
    dirty = true
  }

  // ---- Highlight ----
  const acMetal = M.alu.clone() // turns cold blue at the A/C point
  eng.acLines.forEach((l) => void (l.material = acMetal))
  const animated = new Set<T.Material>([fresh, acMetal]) // keep these: animate() changes them
  const own = new WeakMap<T.Object3D, { color: T.Color; power: number }>()
  const glow = (id: NodeId, on: boolean) => {
    if (id === 'shop') return
    for (const root of objects[id])
      root.traverse((x) => {
        const m = x as K.Mesh
        if (!m.isMesh || !(m.material instanceof T.MeshStandardMaterial)) return
        let was = own.get(m)
        if (!was) {
          if (!animated.has(m.material)) m.material = m.material.clone()
          const s = m.material as K.Mat
          was = { color: s.emissive.clone(), power: s.emissiveIntensity }
          own.set(m, was)
        }
        const s = m.material as K.Mat
        s.emissive.copy(on ? new T.Color(K.RED) : was.color)
        s.emissiveIntensity = on ? (isPoint(id) ? 0.55 : 0.2) : was.power
      })
    if (!isPoint(id)) lines[id].color.set(on ? '#f01e27' : '#9b9da3')
    dirty = true
  }
  const hover = (id: NodeId | null) => {
    if (id === hovered) return
    if (hovered) glow(hovered, false)
    hovered = id
    if (id) glow(id, true)
    canvas.style.cursor = id ? 'pointer' : ''
    o.onHover(id)
  }

  // ---- Pointer ----
  const ray = new T.Raycaster()
  const pick = (e: PointerEvent): NodeId | null => {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera)
    const kids = kidsOf(graph, node)
    const hit = ray.intersectObjects(scene.children, true)[0]
    for (let x: T.Object3D | null = hit?.object ?? null; x; x = x.parent) {
      const id = owner.get(x)
      if (id && kids.includes(id)) return id
    }
    return null
  }
  let drag: { id: number; x: number; pan: number; moved: boolean } | null = null
  const onMove = (e: PointerEvent) => {
    if (drag?.id === e.pointerId) {
      const d = e.clientX - drag.x
      if (Math.abs(d) > 6) drag.moved = true
      if (drag.moved && node === 'shop' && narrow() && !flight) {
        pan = T.MathUtils.clamp(drag.pan - d * 0.018, -5.2, 5.2)
        settle()
      }
      return
    }
    if (e.pointerType !== 'mouse') return
    const r = canvas.getBoundingClientRect()
    mouse.x = (e.clientX - r.left) / r.width - 0.5
    mouse.y = (e.clientY - r.top) / r.height - 0.5
    lastMove = e
  }
  let lastMove: PointerEvent | null = null // looked at once per frame
  const onDown = (e: PointerEvent) => void (drag = { id: e.pointerId, x: e.clientX, pan, moved: false })
  const onUp = (e: PointerEvent) => {
    const d = drag
    drag = null
    if (!d || d.moved || flight) return
    const id = pick(e)
    if (id) o.onPick(id)
  }
  const onLeave = () => {
    drag = null
    lastMove = null
    hover(null)
  }
  const listeners: [string, (e: PointerEvent) => void][] = [['pointermove', onMove], ['pointerdown', onDown], ['pointerup', onUp], ['pointercancel', onLeave], ['pointerleave', onLeave]]
  for (const [type, fn] of listeners) canvas.addEventListener(type, fn as EventListener)

  // ---- What moves at each service ----
  const drawScanner = (t: number) => {
    const c = scr
    c.fillStyle = '#0d1116'
    c.fillRect(0, 0, 512, 320)
    c.fillStyle = K.RED
    c.fillRect(0, 0, 512, 52)
    c.fillStyle = '#ffffff'
    c.font = `600 26px ${o.font}`
    c.fillText('ENGINE SCAN', 20, 35)
    c.fillStyle = '#26303a'
    for (let i = 1; i < 9; i++) c.fillRect(i * 57, 70, 1, 170)
    for (const [color, y, f] of [['#ffffff', 110, 1], ['#ff5a60', 190, 1.7]] as [string, number, number][]) {
      c.strokeStyle = color
      c.lineWidth = 4
      c.beginPath()
      for (let x = 0; x <= 512; x += 4) {
        const a = x * 0.05 * f + t * 4
        c.lineTo(x, y + Math.sin(a) * 9 + (Math.sin(a * 0.5) > 0.93 ? -34 : 0))
      }
      c.stroke()
    }
    c.fillStyle = '#26303a'
    c.fillRect(20, 264, 472, 22)
    c.fillStyle = '#ffffff'
    c.fillRect(20, 264, 472 * (still ? 0.7 : (t * 0.22) % 1), 22)
    scrMap.needsUpdate = true
  }
  const capHome = eng.cap.position.clone()
  const primer = fresh.color.clone()
  const newColor = new T.Color('#b00d16')
  /** t: seconds since the camera arrived. Only the open point moves; everything else is at rest. */
  const animate = (t: number) => {
    const run = still ? 0 : t
    const on = (id: PointId) => (node === id ? smooth(t / 0.9) : 0)
    let k = on('oil')
    eng.cap.position.z = capHome.z - 0.135 * k
    eng.pour.visible = k > 0.05
    eng.pour.scale.setScalar(Math.max(0.01, k))
    eng.stream.visible = k > 0.98
    eng.stream.scale.x = eng.stream.scale.z = 1 + 0.15 * Math.sin(run * 14)
    k = on('brakes')
    brakes.disc.rotation.z = -run * 1.6 * k
    brakes.caliper.position.set(0.19 * k, 0.05 * k, 0.02 * k)
    brakes.padOut.position.set(0.05 * k, 0, 0.1 * k)
    brakes.padIn.position.set(0.12 * k, 0, -0.044)
    k = on('ac')
    eng.acPulley.rotation.x = run * 5 * k
    if (node === 'ac' || !hovered) {
      acMetal.color.copy(M.alu.color).lerp(M.cold.color, k)
      acMetal.metalness = 0.8 * (1 - k)
      acMetal.emissive.copy(M.cold.emissive).multiplyScalar(k)
      acMetal.emissiveIntensity = 0.9
    }
    k = on('engine')
    eng.pulleys.forEach((p, i) => void (p.rotation.x = run * (3 + i) * k))
    eng.cover.position.y = 0.1 * k
    k = on('gearbox')
    gear.root.position.y = 0.02 - 0.09 * k
    gear.shaft.rotation.x = run * 3 * k
    k = on('paint')
    const sweep = still ? 0 : Math.sin(run * 1.8) * 0.3 * k
    spray.position.set(1.4 + sweep, 0.72, -1.3)
    mist.position.x = 1.4 + sweep
    mist.visible = k > 0.5
    fresh.color.copy(primer).lerp(newColor, node === 'paint' ? smooth(t / 4) : 0)
    boothCar.bumper.position.x = 0.28 * on('bumper')
    if (node === 'scan' || node === 'hood') drawScanner(run)
  }
  drawScanner(0)

  // ---- Drawing: only when something changes ----
  const flat = new T.Vector3()
  let rest = false // the scene has been drawn with every moving part back in place
  const draw = (ms: number) => {
    if (flight) {
      const u = T.MathUtils.clamp((ms - flight.start) / flight.time, 0, 1)
      const e = u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2
      flight.eye.getPoint(e, now.eye)
      flight.aim.getPoint(e, now.aim)
      if (u === 1) {
        now.eye.copy(flight.end.eye)
        now.aim.copy(flight.end.aim)
        flight = null
        arrived = ms
      }
      dirty = true
    }
    if (lastMove && !flight) hover(pick(lastMove))
    lastMove = null
    const ease = still ? 1 : 0.09
    if (Math.abs(shiftTo.x - shift.x) + Math.abs(shiftTo.y - shift.y) > 0.001) {
      shift = { x: shift.x + (shiftTo.x - shift.x) * ease, y: shift.y + (shiftTo.y - shift.y) * ease }
      dirty = true
    }
    if (!still && !narrow() && Math.abs(mouse.x - sway.x) + Math.abs(mouse.y - sway.y) > 0.002) {
      sway.x += (mouse.x - sway.x) * 0.06
      sway.y += (mouse.y - sway.y) * 0.06
      dirty = true
    }
    const active = isPoint(node) && !flight
    if (active && (!still || !rest)) {
      animate(still ? 9 : (ms - arrived) / 1000)
      renderer.shadowMap.needsUpdate = dirty = true
      rest = still
    }
    if (!dirty) return
    dirty = false
    const k = now.eye.distanceTo(now.aim) * 0.05
    camera.position.copy(now.eye)
    camera.lookAt(now.aim)
    camera.translateX(sway.x * k)
    camera.translateY(-sway.y * k * 0.6)
    camera.lookAt(now.aim)
    camera.setViewOffset(size.w, size.h, shift.x * size.w, shift.y * size.h, size.w, size.h)
    renderer.render(scene, camera)
    o.onPins(
      flight
        ? []
        : kidsOf(graph, node).flatMap((id) => {
            if (id === 'shop') return []
            pinAt[id][0].localToWorld(flat.set(...pinAt[id][1])).project(camera)
            return [{ id, x: ((flat.x + 1) / 2) * size.w, y: ((1 - flat.y) / 2) * size.h }]
          }),
    )
    if (!ready) {
      ready = true
      o.onReady()
    }
  }

  let frame = 0
  const loop = (ms: number) => {
    frame = requestAnimationFrame(loop)
    draw(ms)
  }

  return {
    /** Flies to a node. `inset` is the part of the canvas covered by the service panel, in pixels. */
    go(id: NodeId, inset: Inset, instant = false) {
      hover(null)
      const stops = route(node, id)
      node = id
      animate(0) // put back what was moved at the previous point
      rest = false
      renderer.shadowMap.needsUpdate = dirty = true
      shiftTo = { x: inset.right / 2 / size.w, y: inset.bottom / 2 / size.h }
      if (instant || still) {
        flight = null
        shift = { ...shiftTo }
        arrived = performance.now()
        settle()
        return
      }
      const path = [{ eye: now.eye.clone(), aim: now.aim.clone() }, ...stops.map(pose)]
      const line = (k: keyof Pose) => new T.CatmullRomCurve3(path.map((p) => p[k]), false, 'centripetal')
      flight = { eye: line('eye'), aim: line('aim'), end: path[path.length - 1], start: performance.now(), time: 700 + 650 * stops.length }
    },
    hover,
    resize(w: number, h: number) {
      if (!w || !h) return
      size = { w, h }
      renderer.setPixelRatio(Math.min(narrow() ? 1.75 : 2, window.devicePixelRatio))
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      if (!flight) settle()
      dirty = true
    },
    /** The web font is ready: paint the texts again. */
    repaint() {
      redraw.forEach((f) => f())
      drawScanner(0)
      dirty = true
    },
    /** Stops drawing while the section is off the screen. */
    run(on: boolean) {
      cancelAnimationFrame(frame)
      if (on) frame = requestAnimationFrame(loop)
    },
    dispose() {
      cancelAnimationFrame(frame)
      for (const [type, fn] of listeners) canvas.removeEventListener(type, fn as EventListener)
      scene.traverse((x) => {
        const m = x as K.Mesh
        if (!m.isMesh) return
        m.geometry.dispose()
        m.material.dispose()
      })
      scene.environment?.dispose()
      blobMap.dispose()
      scrMap.dispose()
      renderer.dispose()
    },
  }
}
