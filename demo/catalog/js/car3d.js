/* 3D "x-ray" car explorer.
 * One procedural body per body style (sedan, SUV, truck, coupe) + named part zones.
 * The car's body style comes from the Models table (repo.modelInfo); a model can also
 * point to its own 3D file (Model3D). Inventory parts map to zones by PartName/Position
 * (zoneKey), so any make/model in stock lights up without per-car 3D work.
 */
{
const T = window.THREE, stage = document.getElementById('stage');
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function boot(app) {
  if (!T || !T.OrbitControls || !stage) { $('#xMsg').textContent = '3D view is not available in this browser.'; return; }
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { $('#xMsg').textContent = '3D view needs WebGL, which this browser has turned off.'; return; }
  $('#xMsg').textContent = '';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  stage.prepend(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
  const HOME = { pos: new T.Vector3(4.5, 2.35, 4.7), target: new T.Vector3(0, 0.62, 0) };
  camera.position.copy(HOME.pos);
  const controls = new T.OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, minDistance: 1.4, maxDistance: 13, maxPolarAngle: Math.PI * 0.53, enablePan: false, autoRotate: !reduce, autoRotateSpeed: 0.7 });
  controls.target.copy(HOME.target);
  scene.add(new T.AmbientLight(0xffffff, 0.55));
  const sun = new T.DirectionalLight(0xffffff, 0.9); sun.position.set(4, 8, 5); scene.add(sun);
  const rim = new T.DirectionalLight(0xff6b6b, 0.25); rim.position.set(-6, 3, -4); scene.add(rim);

  // floor: polar grid + soft shadow
  const grid = new T.PolarGridHelper(3.8, 16, 6, 96, 0x3a3f46, 0x24272c); scene.add(grid);
  const sh = document.createElement('canvas'); sh.width = sh.height = 128;
  const g2 = sh.getContext('2d'), grd = g2.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,.65)'); grd.addColorStop(1, 'rgba(0,0,0,0)'); g2.fillStyle = grd; g2.fillRect(0, 0, 128, 128);
  const shadow = new T.Mesh(new T.PlaneGeometry(6, 2.6), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005; scene.add(shadow);

  // ---- procedural bodies, one per body style (front = +X, left/driver = -Z), lofted from cross-sections.
  // A style is a side profile (keys at stations KX) + landmarks. Part zones are authored once on the sedan
  // and re-placed onto every body by those landmarks, so a new style needs no per-zone work beyond overrides.
  const STYLES = {
    sedan: {
      label: 'Sedan',
      KX:    [2.47, 2.36, 2.05, 1.2, 0.95, 0.25, -0.9, -1.55, -1.85, -2.3, -2.47],
      top:   [0.56, 0.71, 0.8, 0.93, 1.02, 1.37, 1.42, 1.16, 1.0, 0.96, 0.72],
      belt:  [0.5, 0.63, 0.73, 0.86, 0.88, 0.92, 0.95, 0.95, 0.94, 0.9, 0.66],
      w:     [0.66, 0.8, 0.87, 0.9, 0.9, 0.91, 0.91, 0.9, 0.89, 0.84, 0.7],
      ratio: [1, 1, 1, 0.98, 0.9, 0.76, 0.74, 0.8, 0.95, 1, 1],
      bot:   [0.36, 0.3, 0.27, 0.26, 0.26, 0.26, 0.26, 0.26, 0.27, 0.3, 0.38],
      lm: { tipF: 2.47, tipR: -2.47, axleF: 1.42, axleR: -1.42, cowl: 1.16, trunk: -1.82 },
      yScale: 1, zScale: 1, wheel: { y: 0.33, z: 0.8, scale: 1 }, overrides: {}, view: { dist: 1, ty: 0.62 }
    },
    suv: {
      label: 'SUV',
      KX:    [2.35, 2.24, 1.95, 1.18, 0.92, 0.2, -0.9, -1.7, -2.1, -2.27, -2.35],
      top:   [0.84, 1.0, 1.06, 1.13, 1.22, 1.64, 1.68, 1.67, 1.64, 1.56, 1.18],
      belt:  [0.76, 0.9, 0.97, 1.02, 1.04, 1.06, 1.08, 1.08, 1.07, 1.03, 0.92],
      w:     [0.72, 0.85, 0.9, 0.93, 0.93, 0.94, 0.94, 0.93, 0.91, 0.86, 0.74],
      ratio: [1, 1, 1, 0.98, 0.9, 0.8, 0.79, 0.8, 0.84, 0.92, 1],
      bot:   [0.5, 0.45, 0.43, 0.42, 0.42, 0.42, 0.42, 0.42, 0.43, 0.47, 0.54],
      lm: { tipF: 2.35, tipR: -2.35, axleF: 1.42, axleR: -1.38, cowl: 1.18, trunk: -2.05 },
      yScale: 1.15, zScale: 1.03, wheel: { y: 0.385, z: 0.83, scale: 1.15 },
      overrides: { taillight: [-2.3, 1.12, 0.72, 1, 1.5, 0.55] }, view: { dist: 1.04, ty: 0.75 }
    },
    coupe: {
      label: 'Coupe',
      KX:    [2.42, 2.31, 2.0, 1.1, 0.75, 0.0, -0.7, -1.45, -1.8, -2.25, -2.42],
      top:   [0.54, 0.68, 0.78, 0.89, 0.97, 1.31, 1.3, 1.07, 0.98, 0.94, 0.7],
      belt:  [0.5, 0.62, 0.72, 0.84, 0.86, 0.9, 0.92, 0.92, 0.91, 0.88, 0.64],
      w:     [0.68, 0.82, 0.89, 0.93, 0.93, 0.94, 0.95, 0.94, 0.92, 0.86, 0.72],
      ratio: [1, 1, 1, 0.98, 0.88, 0.72, 0.7, 0.82, 0.96, 1, 1],
      bot:   [0.34, 0.28, 0.25, 0.24, 0.24, 0.24, 0.24, 0.24, 0.25, 0.28, 0.36],
      lm: { tipF: 2.42, tipR: -2.42, axleF: 1.5, axleR: -1.4, cowl: 0.85, trunk: -1.65 },
      yScale: 0.97, zScale: 1.03, wheel: { y: 0.33, z: 0.83, scale: 1.05 },
      overrides: { doorF: [0.02, 0.63, 0.96, 1.3, 1, 1] }, hide: ['doorR'], view: { dist: 1, ty: 0.6 }
    },
    truck: { // crew-cab pickup: lofted front + cab, separate open bed
      label: 'Truck',
      KX:    [2.95, 2.86, 2.62, 1.35, 1.05, 0.42, -0.5, -0.8, -0.88],
      top:   [1.22, 1.3, 1.34, 1.4, 1.48, 1.93, 1.96, 1.94, 1.9],
      belt:  [1.12, 1.22, 1.26, 1.3, 1.31, 1.32, 1.34, 1.34, 1.34],
      w:     [0.88, 0.97, 0.99, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
      ratio: [1, 1, 1, 0.98, 0.92, 0.82, 0.8, 0.8, 0.8],
      bot:   [0.48, 0.44, 0.43, 0.42, 0.42, 0.42, 0.42, 0.42, 0.42],
      caps: true,
      bed: { x0: -0.93, x1: -2.95, bot: 0.55, belt: 1.12, rail: 1.36, w: 1.0, floor: 0.9 },
      lm: { tipF: 2.95, tipR: -2.95, axleF: 1.95, axleR: -1.75, cowl: 1.2, trunk: -2.4 },
      yScale: 1.42, zScale: 1.1, wheel: { y: 0.41, z: 0.86, scale: 1.22 },
      overrides: {
        doorF: [0.5, 1.0, 1.01, 0.95, 1.25, 1], doorR: [-0.4, 1.0, 1.01, 0.72, 1.25, 1],
        seatF: [-0.02, 0.72, 0.42], seatR: [-0.6, 0.74, 0],
        taillight: [-2.95, 1.12, 0.9, 1, 1.9, 0.35], bumperR: [-2.98, 0.56, 0, 1, 1, 1.5],
        bumperF: [2.99, 0.6, 0, 1, 1.3, 1.5], grille: [2.97, 0.96, 0, 1, 2.2, 2.0],
        headlight: [2.9, 1.1, 0.68, 1, 1.2, 0.9], hood: [2.1, 1.43, 0, 1.45, 1, 1.25],
        mirror: [1.0, 1.46, 1.13], radiator: [2.76, 0.92, 0, 1, 1.4, 1.4]
      },
      view: { dist: 1.22, ty: 0.85 }
    }
  };
  // Body styles in the data we have no own body for yet: show the closest one and say so.
  const STYLE_ALIAS = { hatchback: 'sedan', wagon: 'suv', crossover: 'suv', van: 'suv', minivan: 'suv', convertible: 'coupe', pickup: 'truck' };

  const xrayMat = new T.ShaderMaterial({
    uniforms: { c: { value: new T.Color(0x9cc4ff) }, p: { value: 2.0 }, a: { value: 0.85 } },
    vertexShader: 'varying vec3 vn; varying vec3 vv; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vn = normalize(normalMatrix * normal); vv = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 c; uniform float p; uniform float a; varying vec3 vn; varying vec3 vv; void main(){ float f = pow(1.0 - abs(dot(normalize(vn), normalize(vv))), p); gl_FragColor = vec4(c, f * a + 0.025); }',
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending
  });
  const shellMat = xrayMat.clone(); shellMat.uniforms.a.value = 0.5; shellMat.uniforms.p.value = 2.4;
  const capMat = new T.MeshBasicMaterial({ color: 0x9cc4ff, transparent: true, opacity: 0.045, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
  const ribMat = new T.LineBasicMaterial({ color: 0x8e98a3, transparent: true, opacity: 0.4 });
  const strMat = new T.LineBasicMaterial({ color: 0xb8c0c8, transparent: true, opacity: 0.55 });
  const line = (pts, m) => new T.Line(new T.BufferGeometry().setFromPoints(pts), m);

  const NA = 14; // points per quarter arc
  const se = (c, e) => Math.sign(c) * Math.abs(c) ** e;
  const profile = spec => (k, x) => {
    const KX = spec.KX, a = spec[k];
    if (x >= KX[0]) return a[0];
    for (let i = 0; i < KX.length - 1; i++) if (x <= KX[i] && x >= KX[i + 1]) {
      const t = (KX[i] - x) / (KX[i] - KX[i + 1]), sm = t * t * (3 - 2 * t);
      return a[i] + (a[i + 1] - a[i]) * sm;
    }
    return a[a.length - 1];
  };
  // cross-section as [z, y]: superellipse lower body + narrower greenhouse. open = no roof (pickup bed walls).
  function section(top, belt, w, wt, bot, open) {
    const lower = [];
    for (let i = 0; i <= NA; i++) { const a = -Math.PI / 2 + (i / NA) * Math.PI / 2; lower.push([w * se(Math.cos(a), 0.35), belt + (belt - bot) * se(Math.sin(a), 0.5)]); }
    if (open) return [[w, top], ...lower.slice().reverse(), ...lower.slice(1).map(([z, y]) => [-z, y]), [-w, top]];
    const half = lower.slice();
    for (let i = 1; i <= NA; i++) { const a = (i / NA) * Math.PI / 2; half.push([wt * se(Math.cos(a), 0.45), belt + (top - belt) * se(Math.sin(a), 0.6)]); }
    const pts = half.slice();
    for (let i = half.length - 2; i >= 0; i--) pts.push([-half[i][0], half[i][1]]);
    return pts;
  }
  function cap(ring) {
    const c = ring.map(v => new T.Vector2(v.z, v.y)), x = ring[0].x;
    const tris = T.ShapeUtils.triangulateShape(c, []); // drops a duplicated end point in place
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(c.flatMap(p => [x, p.y, p.x]), 3));
    geo.setIndex(tris.flat());
    return new T.Mesh(geo, capMat);
  }
  function addLoft(g, rings, belts, caps) {
    const per = rings[0].length, ns = rings.length - 1, pos = [], idx = [];
    rings.forEach(r => r.forEach(v => pos.push(v.x, v.y, v.z)));
    for (let i = 0; i < ns; i++) for (let j = 0; j < per - 1; j++) { const a = i * per + j, b = a + per; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    g.add(new T.Mesh(geo, shellMat));
    const step = Math.max(3, Math.round(ns / 18));
    for (let i = step; i < ns; i += step) g.add(line(rings[i], ribMat));
    for (let j = 0; j < per; j += 3) g.add(line(rings.map(r => r[j]), j % 6 ? ribMat : strMat));
    for (const j of belts) g.add(line(rings.map(r => r[j]), strMat));
    g.add(line(rings[0], strMat), line(rings[ns], strMat));
    if (caps) g.add(cap(rings[0]), cap(rings[ns]));
  }
  function buildBody(spec) {
    const g = new T.Group(), pf = profile(spec), x0 = spec.KX[0], x1 = spec.KX[spec.KX.length - 1];
    // wheel arches: lift the bottom of the skin around each axle so the silhouette reads as a car
    const wr = 0.335 * spec.wheel.scale, ra = wr + 0.055, axles = [spec.lm.axleF, spec.lm.axleR];
    const arch = (x, base) => axles.reduce((y, a) => Math.abs(x - a) < ra ? Math.max(y, spec.wheel.y + Math.sqrt(ra * ra - (x - a) ** 2)) : y, base);
    const ns = Math.round((x0 - x1) * 16), rings = [];
    for (let i = 0; i <= ns; i++) {
      const x = x0 - (i / ns) * (x0 - x1), w = pf('w', x), belt = pf('belt', x);
      rings.push(section(pf('top', x), belt, w, w * pf('ratio', x), Math.min(arch(x, pf('bot', x)), belt - 0.05)).map(([z, y]) => new T.Vector3(x, y, z)));
    }
    addLoft(g, rings, [NA, rings[0].length - 1 - NA], spec.caps);
    // tyre outlines, part of the body silhouette (the clickable wheel zone sits inside)
    for (const a of axles) for (const zc of [-spec.wheel.z, spec.wheel.z]) for (const dz of [-0.1, 0.1]) {
      const pts = []; for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2; pts.push(new T.Vector3(a + Math.cos(t) * wr, spec.wheel.y + Math.sin(t) * wr, zc + dz)); }
      g.add(line(pts, ribMat));
    }
    if (spec.bed) {
      const b = spec.bed, nb = Math.round((b.x0 - b.x1) * 14), br = [];
      for (let i = 0; i <= nb; i++) { const x = b.x0 - (i / nb) * (b.x0 - b.x1); br.push(section(b.rail, b.belt, b.w, b.w, Math.min(arch(x, b.bot), b.belt - 0.05), true).map(([z, y]) => new T.Vector3(x, y, z))); }
      addLoft(g, br, [0, br[0].length - 1], true);
      const fl = new T.Mesh(new T.PlaneGeometry(b.x0 - b.x1 - 0.06, 2 * b.w - 0.1).rotateX(-Math.PI / 2), capMat);
      fl.position.set((b.x0 + b.x1) / 2, b.floor, 0);
      g.add(fl, new T.LineSegments(new T.EdgesGeometry(fl.geometry), ribMat).translateX((b.x0 + b.x1) / 2).translateY(b.floor));
    }
    const len = x0 - (spec.bed ? spec.bed.x1 : x1);
    g.userData.size = { len, width: 2 * Math.max(...spec.w) };
    return g;
  }

  // ---- part zones
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const cyl = (r, l) => new T.CylinderGeometry(r, r, l, 28).rotateX(Math.PI / 2);
  const vcyl = (r, l) => new T.CylinderGeometry(r, r, l, 16);
  const tor = (r, t) => new T.TorusGeometry(r, t, 12, 40);
  const Z = {};
  const zone = (key, label, items) => { Z[key] = { key, label, items }; };
  for (const [s, k, w] of [[-1, 'L', 'left'], [1, 'R', 'right']]) {
    zone('headlight_' + k, `Headlight, ${w}`, [[box(0.2, 0.13, 0.42), [2.28, 0.74, 0.55 * s]]]);
    zone('taillight_' + k, `Tail light, ${w}`, [[box(0.1, 0.14, 0.38), [-2.4, 0.82, 0.58 * s]]]);
    zone('mirror_' + k, `Side mirror, ${w}`, [[box(0.18, 0.12, 0.2), [0.95, 1.0, 1.0 * s]]]);
    zone('doorF_' + k, `Front door, ${w}`, [[box(1.0, 0.55, 0.03), [0.3, 0.66, 0.94 * s]]]);
    zone('doorR_' + k, `Rear door, ${w}`, [[box(0.95, 0.55, 0.03), [-0.75, 0.66, 0.94 * s]]]);
    zone('fender_' + k, `Fender, ${w}`, [[box(0.62, 0.3, 0.03), [1.75, 0.72, 0.94 * s]]]);
    zone('arm_' + k, `Control arm, ${w}`, [[box(0.45, 0.04, 0.07), [1.42, 0.27, 0.48 * s], [0, 0.3 * s, 0]]]);
    zone('strut_' + k, `Strut, ${w}`, [[vcyl(0.045, 0.42), [1.42, 0.56, 0.62 * s]]]);
    zone('seatF_' + k, `Front seat, ${w}`, [[box(0.5, 0.12, 0.5), [-0.15, 0.48, 0.38 * s]], [box(0.12, 0.6, 0.5), [-0.44, 0.8, 0.38 * s], [0, 0, 0.15]]]);
  }
  zone('bumperF', 'Front bumper', [[box(0.14, 0.24, 1.25), [2.36, 0.4, 0]]]);
  zone('bumperR', 'Rear bumper', [[box(0.14, 0.24, 1.25), [-2.36, 0.44, 0]]]);
  zone('hood', 'Hood', [[box(1.12, 0.03, 1.5), [1.76, 0.9, 0], [0, 0, -0.14]]]);
  zone('grille', 'Grille', [[box(0.04, 0.18, 0.7), [2.4, 0.6, 0]]]);
  zone('wheels', 'Wheel', [-1.42, 1.42].flatMap(x => [-0.8, 0.8].flatMap(z => [[tor(0.25, 0.085), [x, 0.33, z]], [cyl(0.19, 0.06), [x, 0.33, z]]])));
  zone('engine', 'Engine', [[box(0.62, 0.38, 0.66), [1.6, 0.58, 0]]]);
  zone('turbo', 'Turbocharger', [[tor(0.09, 0.05), [1.55, 0.6, 0.5], [0, Math.PI / 2, 0]], [cyl(0.05, 0.16), [1.55, 0.6, 0.38]]]);
  zone('trans', 'Transmission', [[box(0.7, 0.26, 0.3), [0.86, 0.42, 0]]]);
  zone('radiator', 'Radiator', [[box(0.05, 0.34, 1.15), [2.2, 0.56, 0]]]);
  zone('ac', 'A/C compressor', [[cyl(0.08, 0.16), [1.95, 0.36, 0.3]]]);
  zone('alternator', 'Alternator', [[cyl(0.09, 0.11), [1.95, 0.64, -0.36]]]);
  zone('starter', 'Starter', [[cyl(0.06, 0.2), [1.18, 0.36, -0.3]]]);
  zone('ecu', 'Engine computer (ECU)', [[box(0.2, 0.04, 0.16), [1.2, 0.8, -0.62]]]);
  zone('abs', 'ABS pump', [[box(0.12, 0.1, 0.12), [1.15, 0.74, 0.62]]]);
  zone('cluster', 'Instrument cluster', [[box(0.04, 0.11, 0.28), [0.62, 1.0, -0.38]]]);
  zone('radio', 'Radio / infotainment', [[box(0.04, 0.14, 0.24), [0.68, 0.92, 0]]]);
  zone('steering', 'Steering wheel', [[tor(0.16, 0.025), [0.42, 0.93, -0.38], [0, Math.PI / 2, 0.35]]]);
  zone('seatR', 'Rear seat', [[box(0.55, 0.12, 1.3), [-1.15, 0.48, 0]], [box(0.12, 0.55, 1.3), [-1.46, 0.78, 0], [0, 0, 0.15]]]);

  const zoneKey = p => {
    const n = p.partName.toLowerCase(), pos = p.position.toLowerCase();
    const s = pos.includes('right') ? 'R' : 'L', rear = pos.includes('rear');
    const rules = [['turbo', 'turbo'], ['throttle', 'engine'], ['molding', 'fender_' + s], ['arch', 'fender_' + s], ['turn signal', 'bumperF'], ['fog', 'bumperF'], ['scoop', 'hood'], ['headlight', 'headlight_' + s], ['tail light', 'taillight_' + s], ['mirror', 'mirror_' + s],
      ['front bumper', 'bumperF'], ['rear bumper', 'bumperR'], ['hood', 'hood'], ['grille', 'grille'], ['door', (rear ? 'doorR_' : 'doorF_') + s],
      ['fender', 'fender_' + s], ['steering', 'steering'], ['airbag', 'steering'], ['wheel', 'wheels'], ['control arm', 'arm_' + s], ['strut', 'strut_' + s],
      ['engine', 'engine'], ['transmission', 'trans'], ['radiator', 'radiator'], ['ac compressor', 'ac'], ['alternator', 'alternator'], ['starter', 'starter'],
      ['ecu', 'ecu'], ['abs', 'abs'], ['instrument', 'cluster'], ['radio', 'radio'], ['seat', rear ? 'seatR' : 'seatF_' + s]];
    const r = rules.find(([k]) => n.includes(k)); return r ? r[1] : null;
  };

  const RED = new T.Color(0xe1141c), GREY = new T.Color(0x6b737c);
  const meshes = [];
  for (const z of Object.values(Z)) {
    z.group = new T.Group(); z.group.userData.key = z.key; z.center = new T.Vector3();
    for (const [geo, pos, rot] of z.items) {
      const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: GREY, transparent: true, opacity: 0.35, roughness: 0.5, metalness: 0.2 }));
      m.userData = { key: z.key, base: new T.Vector3(...pos) }; if (rot) m.rotation.set(...rot); m.userData.rot0 = m.rotation.clone();
      z.group.add(m); meshes.push(m);
    }
    scene.add(z.group);
  }

  // ---- body landmarks: zones are authored on the sedan and re-placed onto any body
  // by piecewise-linear mapping between landmarks (bumper tips, axles, cowl, trunk start).
  // overrides: zone key (or prefix) -> [x, y, |z|] or [x, y, |z|, sx, sy, sz] for zones the mapping can't place.
  const GENERIC = Object.assign({}, STYLES.sedan.lm, { yScale: 1, zScale: 1, wheelY: 0.33, wheelZ: 0.8, wheelScale: 1, overrides: {}, hide: [] });
  const specToBody = s => Object.assign({}, s.lm, { yScale: s.yScale, zScale: s.zScale, wheelY: s.wheel.y, wheelZ: s.wheel.z, wheelScale: s.wheel.scale, overrides: s.overrides || {}, hide: s.hide || [], surf: profile(s) });
  const byPrefix = (map, key) => Object.entries(map || {}).find(([k]) => key === k || key.startsWith(k + '_'));
  function mapper(b) {
    const g = GENERIC, kx = [g.tipR, g.trunk, g.axleR, g.cowl, g.axleF, g.tipF], ky = [b.tipR, b.trunk, b.axleR, b.cowl, b.axleF, b.tipF];
    return x => {
      if (x <= kx[0]) return ky[0] + (x - kx[0]);
      for (let i = 0; i < kx.length - 1; i++) if (x <= kx[i + 1]) return ky[i] + (x - kx[i]) * (ky[i + 1] - ky[i]) / (kx[i + 1] - kx[i]);
      return ky[5] + (x - kx[5]);
    };
  }
  function placeZones(b) {
    const mx = mapper(b);
    for (const z of Object.values(Z)) {
      const ov = byPrefix(b.overrides, z.key), o = ov && ov[1], first = z.items[0][1];
      z.hidden = (b.hide || []).some(k => z.key === k || z.key.startsWith(k + '_'));
      const sx = o && o.length > 3 ? o[3] : 1, sy = o && o.length > 3 ? o[4] : b.yScale, sf = b.surf;
      const pts = z.group.children.map(m => {
        const p = m.userData.base, side = Math.sign(p.z) || 1;
        if (o) return new T.Vector3(o[0] + (p.x - first[0]) * sx, o[1] + (p.y - first[1]) * sy, side * (o[2] + Math.abs(p.z) - Math.abs(first[2])));
        // procedural bodies know their surface: sit side panels and mirrors on the skin, the hood on top
        if (sf && /^(fender|doorF|doorR|mirror)_/.test(z.key)) { const x = mx(p.x); return new T.Vector3(x, p.y * b.yScale, side * (sf('w', x) + (z.key.startsWith('mirror') ? 0.09 : 0.012))); }
        if (sf && z.key === 'hood') { const xa = b.cowl + 0.05, xb = b.tipF - 0.28; return new T.Vector3((xa + xb) / 2, (sf('top', xa) + sf('top', xb)) / 2 + 0.03, 0); }
        if (z.key === 'wheels') return new T.Vector3(mx(p.x), b.wheelY + (p.y - GENERIC.wheelY), side * b.wheelZ);
        return new T.Vector3(mx(p.x), p.y * b.yScale, p.z * b.zScale);
      });
      z.center.set(0, 0, 0); pts.forEach(p => z.center.add(p)); z.center.divideScalar(pts.length);
      z.group.position.copy(z.center);
      z.group.children.forEach((m, i) => {
        m.position.copy(pts[i]).sub(z.center);
        m.rotation.copy(m.userData.rot0);
        if (z.key === 'wheels') m.scale.setScalar(b.wheelScale); else if (o && o.length > 3) m.scale.set(o[3], o[4], o[5]); else m.scale.set(1, b.yScale, b.zScale);
        if (sf && !o && z.key === 'hood') {
          const xa = b.cowl + 0.05, xb = b.tipF - 0.28, x = pts[i].x; // hood spans cowl -> just behind the nose
          m.rotation.z = Math.atan((sf('top', xb) - sf('top', xa)) / (xb - xa));
          m.scale.set((xb - xa) / 1.12, 1, Math.min(b.zScale, (2 * sf('w', x) * sf('ratio', x) - 0.12) / 1.5));
        }
      });
    }
  }

  placeZones(GENERIC);

  // ---- bodies: own 3D file for a model (Models.Model3D, e.g. the AI-generated C300 shell) > body style > sedan
  const cache = {}, built = {};
  let activeBody = '', want = '', view = STYLES.sedan.view;
  function styleBody(style) {
    if (!built[style]) { built[style] = buildBody(STYLES[style]); built[style].visible = false; scene.add(built[style]); }
    return built[style];
  }
  function loadModel3d(metaUrl) {
    if (cache[metaUrl]) return cache[metaUrl];
    return (cache[metaUrl] = fetch(metaUrl).then(r => { if (!r.ok) throw new Error('meta ' + r.status); return r.json(); }).then(meta => new Promise((res, rej) => {
      const url = meta.file.includes('/') ? meta.file : metaUrl.replace(/[^/]+$/, '') + meta.file;
      const onLoad = gltf => {
        let geo = null; gltf.scene.traverse(o => { if (o.isMesh && !geo) geo = o.geometry; });
        if (!geo) return rej(new Error('no mesh'));
        geo.computeVertexNormals();
        const g = new T.Group();
        g.add(new T.Mesh(geo, xrayMat));
        g.add(new T.LineSegments(new T.EdgesGeometry(geo, 32), new T.LineBasicMaterial({ color: 0xb9c9da, transparent: true, opacity: 0.2, depthWrite: false })));
        if ((meta.viewer || {}).left_side === '+Z') g.scale.z = -1; // our convention: driver side = -Z
        const m = meta.measurements || {};
        g.userData.size = { len: m.length || meta.length || 4.7, width: m.width_body || meta.width_body || 1.8 };
        g.visible = false; scene.add(g);
        res({ group: g, meta });
      };
      const emb = (window.MILA_EMBED || {})[url], loader = new T.GLTFLoader();
      if (emb) { const bin = Uint8Array.from(atob(emb), ch => ch.charCodeAt(0)); loader.parse(bin.buffer, '', onLoad, rej); }
      else loader.load(url, onLoad, undefined, rej);
    })));
  }
  // def: { style, model3d, illus }
  function setBody(def) {
    const key = def.model3d || 'style:' + def.style;
    want = key;
    if (key === activeBody) { $('#xIllus').textContent = def.illus; return; }
    const spec = STYLES[def.style];
    if (!def.model3d) return swap(key, styleBody(def.style), specToBody(spec), spec.view, def.illus);
    $('#xMsg').textContent = 'Loading 3D model…';
    loadModel3d(def.model3d).then(({ group, meta }) => {
      if (want !== key) return;
      const v = meta.viewer || {};
      const b = Object.assign({}, GENERIC, v.landmarks, { yScale: v.y_scale, zScale: v.z_scale, wheelY: v.wheel.y, wheelZ: v.wheel.z, wheelScale: v.wheel.scale, overrides: v.overrides || {}, hide: v.hide || [] });
      swap(key, group, b, spec.view, 'AI-generated 3D shell from photos, part zones approximate');
    }).catch(() => { if (want === key) swap('style:' + def.style, styleBody(def.style), specToBody(spec), spec.view, def.illus); });
  }
  function swap(key, group, b, v, illus) {
    $('#xMsg').textContent = '';
    const first = !activeBody;
    Object.values(built).forEach(g => { g.visible = g === group; });
    Object.values(cache).forEach(p => p.then(m => { m.group.visible = m.group === group; }).catch(() => {}));
    activeBody = key; view = v;
    placeZones(b);
    const sz = group.userData.size || { len: 4.94, width: 1.82 };
    shadow.scale.set(sz.len / 4.94, sz.width / 1.82, 1);
    $('#xIllus').textContent = illus;
    homeView();
    paint();
    if (first) { camera.position.copy(HOME.pos); controls.target.copy(HOME.target); }
    else if (sel) focus(sel); else flyTo(HOME.target.clone(), HOME.pos.clone());
  }

  // ---- state: which car the 3D shows. Finder choice wins; the "in stock" chips override it until the finder changes.
  let stock = {}, hover = null, sel = null, onlyStock = false, chip = null, lastFinder = null;
  const label = v => [v.make, v.model].filter(Boolean).join(' ');
  function vehicle() {
    const f = app.st.vehicle, list = app.repo.stockVehicles();
    if (chip) return chip;
    if (f.make && f.model) return f;
    if (f.make) { const m = list.find(x => x.make === f.make); return m ? { make: m.make, model: m.model, year: null } : f; }
    return list[0] ? { make: list[0].make, model: list[0].model, year: null } : { make: '', model: '', year: null };
  }
  function bodyDef(v) {
    const info = app.repo.modelInfo(v), raw = info ? info.bodyStyle : '';
    const style = STYLES[raw] ? raw : STYLE_ALIAS[raw] || 'sedan';
    const lc = l => (l === l.toUpperCase() ? l : l.toLowerCase());
    const illus = STYLES[raw] ? `Generic ${lc(STYLES[raw].label)} body, not to scale`
      : raw ? `No ${raw} body yet, showing a generic ${lc(STYLES[style].label)}`
      : 'Body type not set for this model, showing a generic sedan';
    return { style, model3d: info ? info.model3d : '', illus, styleLabel: raw ? (STYLES[raw] ? STYLES[raw].label : raw[0].toUpperCase() + raw.slice(1)) : '' };
  }
  // car list in the left expander: real stock first, then sample listings; the current car is always listed
  const ICON = {
    sedan: 'M1 12V9l6-1 6-4h12l6 4 8 1v3', suv: 'M1 12V7l5-1 4-4h23l5 4 1 1v5',
    truck: 'M1 12V7l7-1 3-4h10l1 5h17v5', coupe: 'M1 12V9l7-1 7-4h9l9 4 6 1v3'
  };
  const icon = s => `<svg viewBox="0 0 40 16" width="34" height="14" aria-hidden="true"><path d="${ICON[s] || ICON.sedan}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="9.5" cy="12.5" r="2.4" fill="currentColor"/><circle cx="30.5" cy="12.5" r="2.4" fill="currentColor"/></svg>`;
  const side = $('#xSide'), sideBtn = $('#xSideBtn');
  function picker(cur) {
    const el = $('#xCarList'); if (!el) return;
    const list = app.repo.stockVehicles(), key = c => c.make + '|' + c.model;
    const item = c => {
      const d = bodyDef(c), on = key(c) === key(cur);
      return `<li><button type="button" class="xs-i${c.real ? '' : ' demo'}" aria-pressed="${on}" data-car="${esc(key(c))}">${icon(d.style)}<span><b>${esc(label(c))}</b><small>${esc(d.styleLabel || 'Body type not set')}</small></span>${c.count != null ? `<span class="n" aria-label="${c.count} parts">${c.count}</span>` : ''}</button></li>`;
    };
    const group = (t, l) => l.length ? `<li class="xs-g">${t}</li>${l.map(item).join('')}` : '';
    const extra = cur.make && cur.model && !list.some(c => key(c) === key(cur)) ? [cur] : [];
    el.innerHTML = group('Your pick', extra) + group('In stock', list.filter(c => c.real)) + group('Sample listings', list.filter(c => !c.real));
    const d = bodyDef(cur);
    $('#xCur').textContent = cur.make ? label(cur) + (d.styleLabel ? ' · ' + d.styleLabel : '') : 'No cars yet';
    $('#xCnt').textContent = `${list.length} car${list.length === 1 ? '' : 's'} with parts`;
  }
  const wide = () => stage.clientWidth >= 720;
  function setSide(open) {
    side.dataset.open = open; sideBtn.setAttribute('aria-expanded', open);
    applyOffset();
  }
  // keep the car centred in the free part of the stage while the list is open on wide screens
  function applyOffset() {
    const w = stage.clientWidth, h = stage.clientHeight, s = side.dataset.open === 'true' && wide() ? Math.round((side.offsetWidth + 14) / 2) : 0;
    if (s) camera.setViewOffset(w, h, -s, 0, w, h); else camera.clearViewOffset();
  }
  sideBtn.addEventListener('click', () => setSide(side.dataset.open !== 'true'));
  $('#xCarList').addEventListener('click', e => {
    const b = e.target.closest('.xs-i'); if (!b) return;
    const [make, model] = b.dataset.car.split('|');
    chip = { make, model, year: null };
    clearSel(); refresh();
    if (!wide()) setSide(false);
  });
  stage.addEventListener('keydown', e => { if (e.key === 'Escape' && !wide() && side.dataset.open === 'true') { setSide(false); sideBtn.focus(); } });
  function refresh() {
    const f = app.st.vehicle, fk = [f.make, f.model, f.year].join('|');
    if (fk !== lastFinder) { if (lastFinder !== null) chip = null; lastFinder = fk; }
    const v = vehicle(); stock = {};
    for (const p of app.repo.search({ vehicle: v, sort: 'priceAsc' })) { const k = zoneKey(p); if (k && Z[k]) (stock[k] = stock[k] || []).push(p); }
    const n = Object.values(stock).reduce((a, l) => a + l.length, 0);
    const d = bodyDef(v);
    // the picker already shows the count; this line only adds what it can't: a year filter or an empty stock
    const vt = !v.make ? 'No parts in stock right now' : v.year ? `${v.year}: ${n} part${n === 1 ? '' : 's'} in stock` : '';
    $('#xVeh').textContent = vt; $('#xVeh').hidden = !vt;
    picker(v);
    setBody(d);
    paint();
    if (sel) showPanel(sel);
  }
  function paint() {
    for (const z of Object.values(Z)) {
      const has = !!stock[z.key], on = z.key === hover || z.key === sel;
      z.group.visible = (has || !onlyStock) && (has || !z.hidden);
      for (const m of z.group.children) {
        const mat = m.material;
        mat.color.copy(has ? RED : GREY);
        mat.opacity = has ? (on ? 1 : 0.88) : on ? 0.7 : 0.22;
        mat.emissive.setHex(has ? (on ? 0xff3030 : 0x5a0408) : on ? 0x555c63 : 0x000000);
        mat.depthWrite = has; m.renderOrder = has ? 2 : 1; // grey zones never hide a red one behind them
      }
      const sc = z.key === sel ? 1.18 : z.key === hover ? 1.08 : 1;
      z.group.scale.setScalar(sc);
    }
  }

  // ---- tooltip + panel
  const tip = $('#tip'), panel = $('#xPanel');
  const money = n => n == null ? 'Call' : '$' + n.toLocaleString('en-US');
  function tipText(k) {
    const l = stock[k];
    return `<b>${esc(Z[k].label)}</b>${l ? `<span class="in">${l.length} in stock · from ${money(l[0].price)}</span>` : '<span>Not in stock right now</span>'}`;
  }
  function showPanel(k) {
    const l = stock[k] || [];
    panel.hidden = false;
    panel.innerHTML = `<div class="xp-h"><h3>${esc(Z[k].label)}</h3><button type="button" class="x" id="xClose" aria-label="Close">×</button></div>` +
      (l.length ? l.map(p => `<div class="xp-i">
        <div class="xp-ph">${p.photos[0] ? `<img src="${esc(p.photos[0])}" alt="">` : app.drawn(p.category)}</div>
        <div><div class="xp-t">${esc(p.title)}</div><div class="small">OEM ${esc(p.oem || '—')} · ${esc(p.condition)}</div>
        <div class="xp-f"><span class="price">${money(p.price)}</span><button class="btn" type="button" data-open="${esc(p.id)}">Details</button></div></div></div>`).join('')
        : `<p class="small">We don't have this part for the ${esc([vehicle().make, vehicle().model].join(' '))} right now. New cars come in every week.</p><a class="call" href="tel:+14695877645">Ask us: (469) 587-7645</a>`);
  }

  // ---- camera fly-to
  let fly = null;
  function flyTo(target, pos) {
    if (reduce) { controls.target.copy(target); camera.position.copy(pos); return; }
    fly = { t0: performance.now(), from: [controls.target.clone(), camera.position.clone()], to: [target, pos] };
  }
  function focus(k) {
    const c = Z[k].center.clone(), dir = camera.position.clone().sub(controls.target).normalize();
    const dist = k === 'wheels' ? 4.4 : k.startsWith('seat') || k.startsWith('door') || k === 'engine' || k.startsWith('bumper') || k === 'radiator' ? 3.3 : 2.8;
    if (dir.y < 0.25) { dir.y = 0.35; dir.normalize(); }
    flyTo(c, c.clone().add(dir.multiplyScalar(dist)));
  }
  function select(k) { sel = k; controls.autoRotate = false; paint(); showPanel(k); focus(k); }
  function clearSel() { sel = null; panel.hidden = true; paint(); }

  const ray = new T.Raycaster(), ptr = new T.Vector2();
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects(meshes.filter(m => m.parent.visible), false);
    // parts in stock win, even when a grey zone (hood, engine) is in front of them
    const inStock = hits.find(h => stock[h.object.userData.key]);
    if (inStock) return inStock.object.userData.key;
    // small parts (turbo, ECU) are hard to hit: accept a near miss on an in-stock zone
    const tol = (e.pointerType === 'touch' ? 30 : 20), v = new T.Vector3();
    let best = null, bd = tol;
    for (const k of Object.keys(stock)) {
      if (!Z[k].group.visible) continue;
      v.copy(Z[k].center).project(camera);
      const d = Math.hypot((v.x + 1) / 2 * r.width - (e.clientX - r.left), (1 - v.y) / 2 * r.height - (e.clientY - r.top));
      if (d < bd) { bd = d; best = k; }
    }
    if (best) return best;
    return hits[0] ? hits[0].object.userData.key : null;
  }
  let down = null;
  const cv = renderer.domElement;
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const k = pick(e);
    if (k !== hover) { hover = k; paint(); cv.style.cursor = k ? 'pointer' : 'grab'; }
    if (k) { tip.innerHTML = tipText(k); tip.hidden = false; const r = stage.getBoundingClientRect(); tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 230) + 'px'; tip.style.top = (e.clientY - r.top + 14) + 'px'; }
    else tip.hidden = true;
  });
  cv.addEventListener('pointerleave', () => { hover = null; tip.hidden = true; paint(); });
  cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; controls.autoRotate = false; });
  cv.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const k = pick(e); if (k) select(k); else if (sel) clearSel();
  });
  stage.addEventListener('click', e => {
    const o = e.target.closest('[data-open]'); if (o) return app.openPart(o.dataset.open);
    if (e.target.closest('#xClose')) clearSel();
  });
  $('#xReset').addEventListener('click', () => { clearSel(); flyTo(HOME.target.clone(), HOME.pos.clone()); controls.autoRotate = !reduce; });
  $('#xOnly').addEventListener('change', e => { onlyStock = e.target.checked; paint(); });
  document.addEventListener('mila:render', refresh);

  // ---- size + loop (paused off-screen)
  const BASE = HOME.pos.clone(); let sized = false, arF = 1;
  function homeView() { HOME.pos.copy(BASE).multiplyScalar(arF * view.dist); HOME.target.set(0, view.ty, 0); }
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight, ar = w / h; renderer.setSize(w, h, false); camera.aspect = ar; camera.fov = 32; camera.updateProjectionMatrix();
    arF = ar < 0.8 ? 1.85 : ar < 1.25 ? 1.45 : 1; homeView(); applyOffset();
    if (!sized) { camera.position.copy(HOME.pos); sized = true; }
  };
  setSide(wide()); // open on desktop, folded on phones
  const ro = new ResizeObserver(size); ro.observe(stage); size();
  let visible = true;
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) loop(); }); io.observe(stage);
  const ease = t => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  let raf = 0;
  function loop() {
    cancelAnimationFrame(raf);
    if (!visible) return;
    if (fly) {
      const t = Math.min(1, (performance.now() - fly.t0) / 750), k = ease(t);
      controls.target.lerpVectors(fly.from[0], fly.to[0], k); camera.position.lerpVectors(fly.from[1], fly.to[1], k);
      if (t === 1) fly = null;
    }
    if (sel && !reduce) { const s = 1.18 + Math.sin(performance.now() / 260) * 0.04; Z[sel].group.scale.setScalar(s); }
    controls.update(); renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  window.MilaCar3D = { camera, controls, scene };
  refresh(); loop();
}

if (window.MilaApp) boot(window.MilaApp); else document.addEventListener('mila:ready', () => boot(window.MilaApp), { once: true });
}
