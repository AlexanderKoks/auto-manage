/* 3D "x-ray" car explorer.
 * One illustrative body per body type (sedan for now) + named part zones.
 * Inventory parts map to zones by PartName/Position (zoneKey), so the same
 * model lights up stock for any make/model without a per-car 3D file.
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

  // ---- illustrative sedan body (front = +X, left/driver = -Z), lofted from cross-sections
  const KX = [2.47, 2.36, 2.05, 1.2, 0.95, 0.25, -0.9, -1.55, -1.85, -2.3, -2.47];
  const KEYS = {
    top:   [0.56, 0.71, 0.8, 0.93, 1.02, 1.37, 1.42, 1.16, 1.0, 0.96, 0.72],
    belt:  [0.5, 0.63, 0.73, 0.86, 0.88, 0.92, 0.95, 0.95, 0.94, 0.9, 0.66],
    w:     [0.66, 0.8, 0.87, 0.9, 0.9, 0.91, 0.91, 0.9, 0.89, 0.84, 0.7],
    ratio: [1, 1, 1, 0.98, 0.9, 0.76, 0.74, 0.8, 0.95, 1, 1],
    bot:   [0.36, 0.3, 0.27, 0.26, 0.26, 0.26, 0.26, 0.26, 0.27, 0.3, 0.38]
  };
  const prof = (k, x) => {
    const a = KEYS[k];
    if (x >= KX[0]) return a[0];
    for (let i = 0; i < KX.length - 1; i++) if (x <= KX[i] && x >= KX[i + 1]) {
      const t = (KX[i] - x) / (KX[i] - KX[i + 1]), sm = t * t * (3 - 2 * t);
      return a[i] + (a[i + 1] - a[i]) * sm;
    }
    return a[a.length - 1];
  };
  const NS = 56, NA = 14; // stations, points per quarter arc
  const se = (c, e) => Math.sign(c) * Math.abs(c) ** e;
  const ring = x => {
    const top = prof('top', x), belt = prof('belt', x), w = prof('w', x), wt = w * prof('ratio', x), bot = prof('bot', x);
    const pts = [];
    for (let i = 0; i <= NA; i++) { const a = -Math.PI / 2 + (i / NA) * Math.PI / 2; pts.push([w * se(Math.cos(a), 0.35), belt + (belt - bot) * se(Math.sin(a), 0.5)]); }
    for (let i = 1; i <= NA; i++) { const a = (i / NA) * Math.PI / 2; pts.push([wt * se(Math.cos(a), 0.45), belt + (top - belt) * se(Math.sin(a), 0.6)]); }
    const half = pts.slice(); // right side (+z) bottom->top; mirror for left side top->bottom
    for (let i = half.length - 2; i >= 0; i--) pts.push([-half[i][0], half[i][1]]);
    return pts.map(([z, y]) => new T.Vector3(x, y, z));
  };
  const rings = [];
  for (let i = 0; i <= NS; i++) rings.push(ring(2.47 - (i / NS) * 4.94));
  const per = rings[0].length, pos = [], idx = [];
  rings.forEach(r => r.forEach(v => pos.push(v.x, v.y, v.z)));
  for (let i = 0; i < NS; i++) for (let j = 0; j < per - 1; j++) { const a = i * per + j, b = a + per; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const shellGeo = new T.BufferGeometry(); shellGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); shellGeo.setIndex(idx); shellGeo.computeVertexNormals();
  const body = new T.Group();
  body.add(new T.Mesh(shellGeo, new T.MeshStandardMaterial({ color: 0x9fb4c8, transparent: true, opacity: 0.08, depthWrite: false, side: T.DoubleSide, roughness: 0.2, metalness: 0.6 })));
  const ribMat = new T.LineBasicMaterial({ color: 0x8e98a3, transparent: true, opacity: 0.42 });
  const strMat = new T.LineBasicMaterial({ color: 0xb8c0c8, transparent: true, opacity: 0.55 });
  for (let i = 1; i < NS; i += 3) body.add(new T.Line(new T.BufferGeometry().setFromPoints(rings[i]), ribMat));
  for (let j = 0; j < per; j += 3) body.add(new T.Line(new T.BufferGeometry().setFromPoints(rings.map(r => r[j])), j % 6 ? ribMat : strMat));
  // belt line + end caps, brighter
  for (const j of [NA, per - 1 - NA]) body.add(new T.Line(new T.BufferGeometry().setFromPoints(rings.map(r => r[j])), strMat));
  body.add(new T.Line(new T.BufferGeometry().setFromPoints(rings[0]), strMat), new T.Line(new T.BufferGeometry().setFromPoints(rings[NS]), strMat));
  scene.add(body);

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
      m.userData = { key: z.key, base: new T.Vector3(...pos) }; if (rot) m.rotation.set(...rot);
      z.group.add(m); meshes.push(m);
    }
    scene.add(z.group);
  }

  // ---- body landmarks: zones are authored on the generic sedan and re-placed onto any body
  // by piecewise-linear mapping between landmarks (bumper tips, axles, cowl, trunk start).
  const GENERIC = { tipF: 2.47, tipR: -2.47, axleF: 1.42, axleR: -1.42, cowl: 1.16, trunk: -1.82, yScale: 1, zScale: 1, wheelY: 0.33, wheelZ: 0.8, wheelScale: 1, overrides: {} };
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
      const ov = Object.entries(b.overrides || {}).find(([k]) => z.key === k || z.key.startsWith(k + '_'));
      const pts = z.group.children.map(m => {
        const p = m.userData.base, side = Math.sign(p.z) || 1;
        if (ov) return new T.Vector3(ov[1][0] + (p.x - z.items[0][1][0]), ov[1][1], ov[1][2] * side);
        if (z.key === 'wheels') return new T.Vector3(mx(p.x), b.wheelY + (p.y - GENERIC.wheelY), side * b.wheelZ);
        return new T.Vector3(mx(p.x), p.y * b.yScale, p.z * b.zScale);
      });
      z.center.set(0, 0, 0); pts.forEach(p => z.center.add(p)); z.center.divideScalar(pts.length);
      z.group.position.copy(z.center);
      z.group.children.forEach((m, i) => {
        m.position.copy(pts[i]).sub(z.center);
        const ov = Object.entries(b.overrides || {}).find(([k]) => z.key === k || z.key.startsWith(k + '_'));
        if (z.key === 'wheels') m.scale.setScalar(b.wheelScale); else if (ov && ov[1].length > 3) m.scale.set(ov[1][3], ov[1][4], ov[1][5]); else m.scale.set(1, b.yScale, b.zScale);
      });
    }
  }
  placeZones(GENERIC);

  // ---- per-model bodies (AI-generated shells). Others fall back to the generic sedan.
  const BODY_MODELS = [{ make: 'Mercedes-Benz', model: 'C300', meta: 'models/c300.json' }];
  const xrayMat = new T.ShaderMaterial({
    uniforms: { c: { value: new T.Color(0x9cc4ff) }, p: { value: 2.0 }, a: { value: 0.85 } },
    vertexShader: 'varying vec3 vn; varying vec3 vv; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vn = normalize(normalMatrix * normal); vv = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 c; uniform float p; uniform float a; varying vec3 vn; varying vec3 vv; void main(){ float f = pow(1.0 - abs(dot(normalize(vn), normalize(vv))), p); gl_FragColor = vec4(c, f * a + 0.025); }',
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending
  });
  const cache = {};
  let activeBody = 'generic', want = 'generic';
  function loadBody(def) {
    if (cache[def.meta]) return cache[def.meta];
    return (cache[def.meta] = fetch(def.meta).then(r => { if (!r.ok) throw new Error('meta ' + r.status); return r.json(); }).then(meta => new Promise((res, rej) => {
      const url = meta.file.includes('/') ? meta.file : def.meta.replace(/[^/]+$/, '') + meta.file;
      const onLoad = gltf => {
        let geo = null; gltf.scene.traverse(o => { if (o.isMesh && !geo) geo = o.geometry; });
        if (!geo) return rej(new Error('no mesh'));
        geo.computeVertexNormals();
        const g = new T.Group();
        g.add(new T.Mesh(geo, xrayMat));
        g.add(new T.LineSegments(new T.EdgesGeometry(geo, 32), new T.LineBasicMaterial({ color: 0xb9c9da, transparent: true, opacity: 0.2, depthWrite: false })));
        if ((meta.viewer || {}).left_side === '+Z') g.scale.z = -1; // our convention: driver side = -Z
        res({ group: g, meta });
      };
      const emb = (window.MILA_EMBED || {})[url], loader = new T.GLTFLoader();
      if (emb) { const bin = Uint8Array.from(atob(emb), ch => ch.charCodeAt(0)); loader.parse(bin.buffer, '', onLoad, rej); }
      else loader.load(url, onLoad, undefined, rej);
    })));
  }
  function bodyFor(v) { return BODY_MODELS.find(b => b.make === v.make && b.model === v.model) || null; }
  function setBody(def) {
    const key = def ? def.meta : 'generic';
    want = key;
    if (key === activeBody) return;
    if (!def) { swap('generic'); return; }
    $('#xMsg').textContent = 'Loading 3D model…';
    loadBody(def).then(({ group, meta }) => {
      if (want !== key) return;
      if (!group.parent) scene.add(group);
      swap(key, group, meta);
    }).catch(() => { $('#xMsg').textContent = ''; swap('generic'); });
  }
  function swap(key, group, meta) {
    $('#xMsg').textContent = '';
    body.visible = key === 'generic';
    Object.values(cache).forEach(p => p.then(b => { b.group.visible = b.group === group; }).catch(() => {}));
    activeBody = key;
    const v = meta && meta.viewer;
    placeZones(v ? Object.assign({}, GENERIC, v.landmarks, { yScale: v.y_scale, zScale: v.z_scale, wheelY: v.wheel.y, wheelZ: v.wheel.z, wheelScale: v.wheel.scale, overrides: v.overrides || {} }) : GENERIC);
    $('#xIllus').textContent = v ? 'AI-generated 3D shell from photos, part zones approximate' : 'Illustrative body, not to scale';
    paint();
    if (sel) focus(sel);
  }

  // ---- state from inventory
  let stock = {}, hover = null, sel = null, onlyStock = false;
  const DEFAULT_V = { make: 'Mercedes-Benz', model: 'C300', year: null };
  const vehicle = () => (app.st.vehicle.make ? app.st.vehicle : DEFAULT_V);
  function refresh() {
    const v = vehicle(); stock = {};
    for (const p of app.repo.search({ vehicle: v, sort: 'priceAsc' })) { const k = zoneKey(p); if (k && Z[k]) (stock[k] = stock[k] || []).push(p); }
    const n = Object.values(stock).reduce((a, l) => a + l.length, 0);
    const name = [v.year, v.make, v.model].filter(Boolean).join(' ');
    $('#xVeh').textContent = app.st.vehicle.make ? `${name}: ${n} part${n === 1 ? '' : 's'} in stock on the model` : `Demo car: Mercedes-Benz C300. ${n} parts in stock. Pick your car above to light up its parts.`;
    setBody(bodyFor(v));
    paint();
    if (sel) showPanel(sel);
  }
  function paint() {
    for (const z of Object.values(Z)) {
      const has = !!stock[z.key], on = z.key === hover || z.key === sel;
      z.group.visible = has || !onlyStock;
      for (const m of z.group.children) {
        const mat = m.material;
        mat.color.copy(has ? RED : GREY);
        mat.opacity = has ? (on ? 1 : 0.88) : on ? 0.7 : 0.22;
        mat.emissive.setHex(has ? (on ? 0xff3030 : 0x5a0408) : on ? 0x555c63 : 0x000000);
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
    const hit = ray.intersectObjects(meshes.filter(m => m.parent.visible), false)[0];
    return hit ? hit.object.userData.key : null;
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
  const BASE = HOME.pos.clone(); let sized = false;
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight, ar = w / h; renderer.setSize(w, h, false); camera.aspect = ar; camera.fov = 32; camera.updateProjectionMatrix();
    HOME.pos.copy(BASE).multiplyScalar(ar < 0.8 ? 1.85 : ar < 1.25 ? 1.45 : 1);
    if (!sized) { camera.position.copy(HOME.pos); sized = true; }
  };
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
