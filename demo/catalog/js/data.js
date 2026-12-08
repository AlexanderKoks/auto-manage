/* Mila Auto Parts: data-access layer.
 *
 * UI talks only to PartsRepository. A "source" just has load() -> {parts, fitments, models}
 * in the Google Sheet column format ("Mila Auto Parts v2": Parts + Fitments + Models tabs).
 * Models is a small reference tab, one row per car model (not per part):
 *   Make, Model, BodyStyle (Sedan/SUV/Truck/Coupe/...), Model3D (optional own 3D file), YearFrom, YearTo
 * Swap the source, keep the UI:
 *   SnapshotSource - static JSON file (claude.ai demo, fallback)
 *   ApiSource      - our /api/parts (Vercel function -> Apps Script Web App, public columns only;
 *                    never expose the raw sheet). Later the same endpoint can read Postgres.
 *   SiteSource     - what the site uses: ApiSource, falls back to the snapshot, can add demo samples.
 */
(function (global) {
  'use strict';

  // Sheet status -> public availability. Anything not listed (Draft) stays private.
  const PUBLIC_STATUS = { Ready: 'available', Listed: 'available', Sold: 'sold', Shipped: 'sold' };

  const CATEGORIES = [
    ['engine', 'Engine & turbo', ['Turbocharger', 'Engine', 'Transmission', 'Throttle']],
    ['lighting', 'Lighting', ['Headlight', 'Tail Light', 'Turn Signal', 'Fog Light']],
    ['body', 'Body & mirrors', ['Bumper', 'Hood', 'Fender', 'Grille', 'Door', 'Mirror', 'Molding']],
    ['electrical', 'Electrical', ['Alternator', 'Starter', 'ECU', 'Instrument Cluster', 'Radio']],
    ['cooling', 'Cooling & A/C', ['Radiator', 'AC Compressor']],
    ['interior', 'Interior', ['Seat', 'Steering Wheel', 'Airbag']],
    ['chassis', 'Wheels & suspension', ['Wheel', 'Control Arm', 'Strut']],
    ['brakes', 'Brakes', ['ABS']]
  ];
  const categoryOf = name => {
    const n = String(name || '').toLowerCase();
    const hit = CATEGORIES.find(c => c[2].some(k => n.includes(k.toLowerCase())));
    return hit ? hit[0] : 'other';
  };
  const categoryLabel = id => (CATEGORIES.find(c => c[0] === id) || [0, 'Other'])[1];

  const num = v => { const n = Number(String(v ?? '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null; };
  const str = v => String(v ?? '').trim();
  const norm = s => str(s).toLowerCase().replace(/[^a-z0-9]/g, '');

  // Same rule as the AppSheet Title formula, for rows where Title is still empty.
  const autoTitle = (r, b) => [b.yearFrom ? b.yearFrom + (b.yearTo && b.yearTo !== b.yearFrom ? '-' + b.yearTo : '') : '',
    b.make, b.model, str(r.Position), str(r.PartName), str(r.TitleExtra)].filter(Boolean).join(' ');

  // Sheet row -> public Part DTO. The only place that knows sheet column names.
  function mapSheet(raw) {
    const fitByPart = {};
    for (const f of raw.fitments || []) {
      const id = str(f.PartID); if (!id) continue;
      (fitByPart[id] = fitByPart[id] || []).push({
        make: str(f.Make), model: str(f.Model),
        yearFrom: num(f.YearFrom), yearTo: num(f.YearTo) ?? num(f.YearFrom), notes: str(f.Notes)
      });
    }
    const parts = [];
    for (const r of raw.parts || []) {
      const availability = PUBLIC_STATUS[str(r.Status)];
      if (!availability || !str(r.PartID) || !str(r.Make)) continue;
      const base = { make: str(r.Make), model: str(r.Model), yearFrom: num(r.YearFrom), yearTo: num(r.YearTo) ?? num(r.YearFrom), notes: '' };
      const extra = (fitByPart[str(r.PartID)] || []).filter(f => !(f.make === base.make && f.model === base.model && f.yearFrom === base.yearFrom && f.yearTo === base.yearTo));
      const photos = [];
      for (let i = 1; i <= 10; i++) { const p = str(r['Photo' + i]); if (p) photos.push(p); }
      parts.push({
        id: str(r.PartID), sku: str(r.SKU), title: str(r.Title) || autoTitle(r, base),
        partName: str(r.PartName), position: str(r.Position), oem: str(r.OEMNumber),
        brand: str(r.Manufacturer), partslink: str(r.PartslinkNumber), demo: /^(true|1|yes)$/i.test(str(r.IsDemo)),
        condition: str(r.Condition) || 'Used', price: num(r.Price), availability,
        category: categoryOf(r.PartName), photos, diagram: str(r.DiagramURL),
        addedAt: str(r.AddedAt), fitments: [base, ...extra]
      });
    }
    return parts;
  }

  // Models tab -> body style lookup. YearFrom/YearTo let one model have generations with different bodies.
  function mapModels(rows) {
    return (rows || []).filter(r => str(r.Make) && str(r.Model)).map(r => ({
      make: str(r.Make), model: str(r.Model), bodyStyle: str(r.BodyStyle).toLowerCase(),
      model3d: str(r.Model3D), yearFrom: num(r.YearFrom), yearTo: num(r.YearTo) ?? num(r.YearFrom)
    }));
  }

  class SnapshotSource {
    constructor(url) { this.url = url; }
    async load() {
      const res = await fetch(this.url, { cache: 'no-cache' });
      if (!res.ok) throw new Error('Data file HTTP ' + res.status);
      return res.json();
    }
  }

  // Our API (/api/parts). Same {parts, fitments, models} shape, public columns only, photos as URLs.
  class ApiSource {
    constructor(endpoint, timeoutMs) { this.endpoint = endpoint; this.timeoutMs = timeoutMs || 12000; }
    async load() {
      const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), this.timeoutMs);
      try {
        const res = await fetch(this.endpoint, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error('API HTTP ' + res.status);
        const data = await res.json();
        if (!Array.isArray(data.parts)) throw new Error('API answer has no parts');
        return data;
      } finally { clearTimeout(t); }
    }
  }

  // Demo samples (IsDemo) from the snapshot go after the live rows; live rows always win.
  function withSamples(live, snap) {
    const ids = new Set(live.parts.map(p => str(p.PartID)));
    const samples = (snap.parts || []).filter(p => /^(true|1|yes)$/i.test(str(p.IsDemo)) && !ids.has(str(p.PartID)));
    const sampleIds = new Set(samples.map(p => str(p.PartID)));
    const key = m => norm(m.Make) + '|' + norm(m.Model) + '|' + str(m.YearFrom);
    const liveModels = live.models || [], have = new Set(liveModels.map(key));
    return Object.assign({}, live, {
      parts: live.parts.concat(samples),
      fitments: (live.fitments || []).concat((snap.fitments || []).filter(f => sampleIds.has(str(f.PartID)))),
      models: liveModels.concat((snap.models || []).filter(m => !have.has(key(m))))
    });
  }

  class SiteSource {
    constructor(cfg = {}) {
      this.cfg = cfg; this.snapshot = new SnapshotSource(cfg.snapshot || 'data/sheet-snapshot.json');
      this.mode = 'snapshot'; this.generatedAt = '';
    }
    async load() {
      if (!this.cfg.api) return this.snapshot.load();
      let live;
      try { live = await new ApiSource(this.cfg.api, this.cfg.timeoutMs).load(); }
      catch (e) { console.warn('[MilaData] live data unavailable, showing the snapshot:', e.message); return this.snapshot.load(); }
      this.mode = 'live'; this.generatedAt = str(live.generatedAt);
      if (!this.cfg.includeSamples) return live;
      try { return withSamples(live, await this.snapshot.load()); } catch (e) { return live; }
    }
  }

  class PartsRepository {
    constructor(source) { this.source = source; this.parts = []; this.models = []; }
    async init() { const raw = await this.source.load(); this.parts = mapSheet(raw); this.models = mapModels(raw.models); return this; }
    get(id) { return this.parts.find(p => p.id === id) || null; }

    static fits(part, v) {
      if (!v || !v.make) return true;
      return part.fitments.some(f => f.make === v.make && (!v.model || f.model === v.model) &&
        (!v.year || ((f.yearFrom ?? -Infinity) <= v.year && v.year <= (f.yearTo ?? Infinity))));
    }

    // Vehicle options come from parts + fitments, so a cross-fit part shows up under every car it fits.
    vehicles() {
      const makes = {};
      for (const p of this.parts) for (const f of p.fitments) {
        const m = (makes[f.make] = makes[f.make] || {});
        const yrs = (m[f.model] = m[f.model] || new Set());
        if (f.yearFrom) for (let y = f.yearFrom; y <= (f.yearTo || f.yearFrom); y++) yrs.add(y);
      }
      return makes;
    }

    // Body style for a vehicle: exact model + year first, then model without years. null = unknown.
    modelInfo(v) {
      if (!v || !v.make || !v.model) return null;
      const hits = this.models.filter(m => norm(m.make) === norm(v.make) && norm(m.model) === norm(v.model));
      const yearOk = m => !v.year || !m.yearFrom || (m.yearFrom <= v.year && v.year <= (m.yearTo || m.yearFrom));
      // a year outside every generation keeps the body style but not a generation-specific 3D file
      return hits.find(m => m.yearFrom && v.year && yearOk(m)) || hits.find(m => !m.yearFrom) || hits.find(yearOk) ||
        (hits[0] ? Object.assign({}, hits[0], { model3d: '' }) : null);
    }

    // Cars that have parts in stock (the part's own make/model, not every cross-fit), real stock first.
    stockVehicles() {
      const by = {};
      for (const p of this.parts) {
        if (p.availability !== 'available') continue;
        const f = p.fitments[0], k = f.make + '|' + f.model;
        const e = (by[k] = by[k] || { make: f.make, model: f.model, count: 0, real: 0 });
        e.count++; if (!p.demo) e.real++;
      }
      // count what the 3D view will light up (cross-fit parts included), so the chip and the view agree
      for (const e of Object.values(by)) { const l = this.search({ vehicle: { make: e.make, model: e.model } }); e.count = l.length; e.real = l.filter(p => !p.demo).length; }
      return Object.values(by).sort((a, b) => (b.real > 0) - (a.real > 0) || b.count - a.count || (a.make + a.model).localeCompare(b.make + b.model));
    }

    search(q = {}) {
      const text = norm(q.text);
      let list = this.parts.filter(p =>
        (q.includeSold || p.availability === 'available') &&
        PartsRepository.fits(p, q.vehicle) &&
        (!q.categories || !q.categories.length || q.categories.includes(p.category)) &&
        (!q.conditions || !q.conditions.length || q.conditions.includes(p.condition)) &&
        (q.maxPrice == null || p.price == null || p.price <= q.maxPrice) &&
        (!text || norm(p.oem).includes(text) || norm(p.sku).includes(text) || norm(p.partslink).includes(text) ||
          norm([p.title, p.partName, p.position, p.brand, ...p.fitments.map(f => f.make + f.model)].join(' ')).includes(text))
      );
      const by = {
        newest: (a, b) => b.addedAt.localeCompare(a.addedAt),
        priceAsc: (a, b) => (a.price ?? 1e9) - (b.price ?? 1e9),
        priceDesc: (a, b) => (b.price ?? -1) - (a.price ?? -1)
      }[q.sort || 'newest'];
      list = list.slice().sort((a, b) => (a.availability === b.availability ? 0 : a.availability === 'available' ? -1 : 1) || (a.demo - b.demo) || by(a, b));
      return list;
    }

    counts(list, key) { const c = {}; for (const p of list) c[p[key]] = (c[p[key]] || 0) + 1; return c; }
  }

  global.MilaData = { PartsRepository, SnapshotSource, ApiSource, SiteSource, withSamples, mapSheet, mapModels, categoryLabel, CATEGORIES };
})(window);
