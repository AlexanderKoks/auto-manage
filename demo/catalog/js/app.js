{
const { PartsRepository, SiteSource, categoryLabel, CATEGORIES } = window.MilaData;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => n == null ? 'Call' : '$' + n.toLocaleString('en-US');
const PHONE = '+14695877645', PHONE_TXT = '(469) 587-7645';
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// Drawn stand-in for parts that have no photos yet: the part on a MILA stand.
const ICON = {
  engine: '<circle cx="60" cy="40" r="22" fill="#8d9298"/><circle cx="60" cy="40" r="12" fill="#3b3f45"/><path d="M60 28v24M48 40h24M52 32l16 16M68 32L52 48" stroke="#b9bdc2" stroke-width="2"/><rect x="80" y="30" width="18" height="20" rx="3" fill="#24272b"/>',
  lighting: '<path d="M26 52c0-18 14-30 40-30h22c6 0 8 6 6 12l-6 18c-2 5-5 8-11 8H34c-5 0-8-3-8-8z" fill="#b7bcc2"/><circle cx="50" cy="40" r="11" fill="#e9ecef" stroke="#7d838a" stroke-width="3"/><circle cx="76" cy="40" r="7" fill="#e9ecef" stroke="#7d838a" stroke-width="3"/><path d="M28 56h60" stroke="#e1141c" stroke-width="3"/>',
  body: '<path d="M18 50l8-14c3-5 7-7 13-7h34c6 0 10 2 14 7l10 14z" fill="#9aa0a6"/><rect x="14" y="48" width="92" height="10" rx="4" fill="#6f747a"/><circle cx="36" cy="58" r="8" fill="#24272b"/><circle cx="84" cy="58" r="8" fill="#24272b"/><path d="M40 33h18v13H32zM62 33h12l8 13H62z" fill="#dfe3e7"/>',
  electrical: '<rect x="30" y="20" width="60" height="40" rx="6" fill="#3a3e44"/><rect x="36" y="26" width="48" height="28" rx="3" fill="#565b62"/><path d="M64 28l-12 14h9l-4 12 13-16h-9z" fill="#e1141c"/><path d="M38 60v6M50 60v6M70 60v6M82 60v6" stroke="#8d9298" stroke-width="3"/>',
  cooling: '<rect x="24" y="20" width="72" height="42" rx="4" fill="#8d9298"/><path d="M30 26v30M36 26v30M42 26v30M48 26v30M54 26v30M60 26v30M66 26v30M72 26v30M78 26v30M84 26v30M90 26v30" stroke="#5f646a" stroke-width="2"/>',
  interior: '<path d="M44 14h22c5 0 8 4 7 9l-5 24H44l-5-24c-1-5 2-9 5-9z" fill="#3f4349"/><path d="M38 48h40c5 0 8 4 7 8l-1 4H34l-2-4c-1-4 2-8 6-8z" fill="#2b2e33"/><path d="M50 22h12" stroke="#e1141c" stroke-width="3"/>',
  chassis: '<circle cx="60" cy="40" r="26" fill="#24272b"/><circle cx="60" cy="40" r="17" fill="#a9aeb4"/><circle cx="60" cy="40" r="5" fill="#3b3f45"/><path d="M60 24v10M60 46v10M44 40h10M66 40h10M49 29l7 7M64 44l7 7M71 29l-7 7M56 44l-7 7" stroke="#6f747a" stroke-width="3"/>',
  brakes: '<circle cx="56" cy="40" r="24" fill="#9aa0a6"/><circle cx="56" cy="40" r="8" fill="#5f646a"/><path d="M70 18c10 4 16 12 16 22s-6 18-16 22z" fill="#e1141c"/>',
  other: '<rect x="34" y="22" width="52" height="36" rx="6" fill="#8d9298"/><path d="M34 34h52" stroke="#5f646a" stroke-width="3"/>'
};
const drawn = (cat, big) => `<svg viewBox="0 0 120 92" width="${big ? '70%' : '78%'}" role="img" aria-label="Photo coming soon"><g>${ICON[cat] || ICON.other}</g><rect x="8" y="70" width="104" height="13" rx="2" fill="#1d1f22"/><text x="60" y="79.5" text-anchor="middle" font-family="Saira Semi Condensed,sans-serif" font-size="7" font-weight="800" font-style="italic" fill="#e1141c">MILA <tspan fill="#fff" font-style="normal" font-weight="600">AUTO PARTS</tspan></text></svg>`;

const source = new SiteSource(window.MILA_CONFIG || {});
const repo = new PartsRepository(source);
const st = Object.assign({ vehicle: { make: '', model: '', year: null }, text: '', categories: [], conditions: [], maxPrice: null, includeSold: false, sort: 'newest' }, store.get('mila.filters', {}));
const save = () => store.set('mila.filters', { vehicle: st.vehicle, sort: st.sort });
const vText = v => [v.year, v.make, v.model].filter(Boolean).join(' ');

function fillFinder() {
  const tree = repo.vehicles(), mk = $('#fMake'), md = $('#fModel'), yr = $('#fYear');
  const opts = (arr, none, sel) => `<option value="">${none}</option>` + arr.map(x => `<option${String(x) === String(sel) ? ' selected' : ''}>${esc(x)}</option>`).join('');
  mk.innerHTML = opts(Object.keys(tree).sort(), 'Any make', st.vehicle.make);
  const models = st.vehicle.make ? Object.keys(tree[st.vehicle.make] || {}).sort() : [];
  md.innerHTML = opts(models, 'Any model', st.vehicle.model); md.disabled = !models.length;
  const years = st.vehicle.model ? [...(tree[st.vehicle.make]?.[st.vehicle.model] || [])].sort((a, b) => b - a) : [];
  yr.innerHTML = opts(years, 'Any year', st.vehicle.year); yr.disabled = !years.length;
}

function filters(list) {
  const base = repo.search({ ...st, categories: [], conditions: [] });
  const cc = repo.counts(base, 'category'), co = repo.counts(base, 'condition');
  const box = (name, id, label, n, on) => `<label class="chk"><input type="checkbox" data-${name}="${esc(id)}"${on ? ' checked' : ''}> ${esc(label)}<small>${n || 0}</small></label>`;
  $('#cats').innerHTML = CATEGORIES.filter(c => cc[c[0]] || st.categories.includes(c[0])).map(c => box('cat', c[0], c[1], cc[c[0]], st.categories.includes(c[0]))).join('');
  const conds = [...new Set(repo.parts.map(p => p.condition))].sort();
  $('#conds').innerHTML = conds.map(c => box('cond', c, c, co[c], st.conditions.includes(c))).join('');
  $('#pv').textContent = st.maxPrice == null ? 'any' : 'up to $' + st.maxPrice;
}

function card(p) {
  const v = st.vehicle, img = p.photos[0];
  const fit = v.make && v.model ? `<div class="fit">✓ Fits your ${esc(vText(v))}</div>` : '';
  const years = p.fitments[0].yearFrom ? `${p.fitments[0].yearFrom}–${p.fitments[0].yearTo}` : '';
  const more = p.fitments.length > 1 ? ` · +${p.fitments.length - 1} more vehicles` : '';
  return `<button class="card${p.availability === 'sold' ? ' sold' : ''}" data-id="${esc(p.id)}" type="button">
   <div class="ph">${img ? `<img loading="lazy" src="${esc(img)}" alt="">` : `<div style="display:grid;place-items:center;height:100%">${drawn(p.category)}</div>`}
    <span class="tag${p.availability === 'sold' ? ' sold' : ''}">${p.availability === 'sold' ? 'Sold' : esc(categoryLabel(p.category))}</span>
    ${p.photos.length > 1 ? `<span class="n">${p.photos.length} photos</span>` : ''}${p.demo ? '<span class="demo">Sample listing</span>' : ''}</div>
   <div class="body"><h3>${esc(p.partName)}${p.position ? ` <span class="meta">· ${esc(p.position)}</span>` : ''}</h3>
    <div class="meta">${esc(years)} ${esc(p.fitments[0].make)} ${esc(p.fitments[0].model)}${esc(more)}</div>
    <div class="meta">${p.oem ? 'OEM ' + esc(p.oem) : p.partslink ? 'Partslink ' + esc(p.partslink) : esc(p.brand || 'Part # on request')}</div>${fit}
    <div class="foot"><span class="price">${money(p.price)}</span><span class="cond">${esc(p.condition)}</span></div></div></button>`;
}

function render() {
  const list = repo.search(st);
  filters(list);
  const v = st.vehicle;
  $('#count').textContent = `${list.length} part${list.length === 1 ? '' : 's'}${v.make ? '' : ' in stock'}`;
  $('#garage').innerHTML = v.make ? `<span class="garage">My car: ${esc(vText(v))}<button type="button" id="clrCar" aria-label="Clear vehicle">✕</button></span>` : '';
  $('#grid').innerHTML = list.length ? list.map(card).join('') :
    `<div class="empty" style="grid-column:1/-1"><h3 style="margin:0 0 6px">No matching parts right now</h3><p class="small">New parts come in every week from the cars we repair. Call ${PHONE_TXT} and we will check the warehouse for your ${esc(vText(v) || 'car')}.</p><button class="btn" type="button" id="clrAll">Clear filters</button></div>`;
  save();
  document.dispatchEvent(new Event('mila:render'));
}

// ---- part sheet
let lastFocus = null;
function openPart(id) {
  const p = repo.get(id); if (!p) return closePart(true);
  const v = st.vehicle, sh = $('#sheet');
  const slides = p.photos.length ? p.photos.map((src, i) => `<div><img class="bk" src="${esc(src)}" alt=""><img src="${esc(src)}" alt="${esc(p.partName)} photo ${i + 1}"></div>`).join('') : `<div>${drawn(p.category, true)}</div>`;
  const fitsMe = v.make && v.model ? PartsRepository.fits(p, v) : null;
  const ft = f => `${f.yearFrom ? f.yearFrom + (f.yearTo !== f.yearFrom ? '–' + f.yearTo : '') : ''} ${f.make} ${f.model}`;
  const msg = encodeURIComponent(`Hi, is this part available? ${p.title} (SKU ${p.sku})`);
  sh.innerHTML = `<div class="sh-top"><b>SKU ${esc(p.sku)}</b><button class="x" type="button" id="close" aria-label="Close">×</button></div>
  <div class="sh">
   <div class="gal"><div class="slides" id="slides" tabindex="0" aria-label="Photos">${slides}</div>
    ${p.photos.length > 1 ? `<button class="nav p" type="button" data-step="-1" aria-label="Previous photo">‹</button><button class="nav n" type="button" data-step="1" aria-label="Next photo">›</button>
    <div class="thumbs">${p.photos.map((s, i) => `<button type="button" data-go="${i}" aria-label="Photo ${i + 1}"${i ? '' : ' aria-current="true"'}><img src="${esc(s)}" alt=""></button>`).join('')}</div>` : (p.photos.length ? '' : '<p class="small">Photos coming soon. Ask us and we will text you pictures.</p>')}</div>
   <div class="info">
    <div class="small">${esc(categoryLabel(p.category))} · ${esc(p.condition)}</div>
    <h2 id="shTitle">${esc(p.title)}</h2>${p.demo ? '<div class="note" style="margin-bottom:8px">Sample listing for the demo, not real stock.</div>' : ''}
    <div class="price">${money(p.price)}</div>
    ${p.availability === 'sold' ? '<div class="verdict no">This part has been sold. Call us, we may have another one.</div>' :
      fitsMe === true ? `<div class="verdict">✓ Fits your ${esc(vText(v))}</div>` : fitsMe === false ? `<div class="verdict no">Not listed for your ${esc(vText(v))}. Check the OEM number or ask us.</div>` : ''}
    <div class="ctas"><a class="main" href="tel:${PHONE}">Call ${PHONE_TXT}</a><a href="sms:${PHONE}?&body=${msg}">Text us</a><a href="https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(p.oem || p.partslink || p.title)}" target="_blank" rel="noopener">Find on eBay</a></div>
    <table><tbody>
     <tr><th>OEM number</th><td>${esc(p.oem || '—')}</td></tr>
     ${p.brand ? `<tr><th>Brand</th><td>${esc(p.brand)}</td></tr>` : ''}
     ${p.partslink ? `<tr><th>Partslink #</th><td>${esc(p.partslink)}</td></tr>` : ''}
     ${p.position ? `<tr><th>Position</th><td>${esc(p.position)}</td></tr>` : ''}
     <tr><th>Condition</th><td>${esc(p.condition)}</td></tr>
     <tr><th>From vehicle</th><td>${esc(ft(p.fitments[0]))}</td></tr>
     <tr><th>Availability</th><td>${p.availability === 'sold' ? 'Sold' : 'In stock, Dallas 75243'}</td></tr>
    </tbody></table>
   </div>
  </div>
  <div class="blk"><h3>Fits these vehicles</h3><div class="fits">${p.fitments.map(f => `<div class="${v.make && PartsRepository.fits({ fitments: [f] }, v) ? 'me' : ''}">${esc(ft(f))}${f.notes ? `<div class="small">${esc(f.notes)}</div>` : ''}</div>`).join('')}</div>
   <p class="small">Always match the OEM number on your old part. Not sure? Send us a photo of the label.</p></div>
  ${p.diagram ? `<div class="blk"><h3>Where it sits</h3><figure class="diag" style="margin:0"><img src="${esc(p.diagram)}" alt="Illustration showing where the ${esc(p.partName)} sits in the engine bay"></figure></div>` : ''}
  <div class="blk"><h3>Ask about this part</h3>
   <form class="ask" id="ask"><div class="two"><input type="text" required placeholder="Your name" aria-label="Your name"><input type="text" required placeholder="Phone" aria-label="Phone" inputmode="tel"></div>
    <input type="text" placeholder="VIN or year / make / model (optional)" aria-label="VIN or vehicle">
    <button class="btn" type="submit">Send request</button><div id="askOut" role="status"></div></form></div>`;
  lastFocus = document.activeElement;
  sh.hidden = false; requestAnimationFrame(() => document.body.classList.add('open'));
  sh.scrollTop = 0; $('#close').focus();
  if (location.hash !== '#part-' + id) history.replaceState(null, '', '#part-' + id);
}
function closePart(fromHash) {
  document.body.classList.remove('open');
  setTimeout(() => { if (!document.body.classList.contains('open')) $('#sheet').hidden = true; }, 260);
  if (!fromHash && location.hash.startsWith('#part-')) history.replaceState(null, '', '#catalog');
  if (lastFocus) lastFocus.focus();
}
function slideTo(i) {
  const s = $('#slides'); if (!s) return;
  const n = s.children.length; i = (i + n) % n;
  s.scrollTo({ left: i * s.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
const curSlide = () => { const s = $('#slides'); return s ? Math.round(s.scrollLeft / s.clientWidth) : 0; };

// ---- events
$('#fMake').addEventListener('change', e => { st.vehicle = { make: e.target.value, model: '', year: null }; fillFinder(); render(); });
$('#fModel').addEventListener('change', e => { st.vehicle = { ...st.vehicle, model: e.target.value, year: null }; fillFinder(); render(); });
$('#fYear').addEventListener('change', e => { st.vehicle = { ...st.vehicle, year: Number(e.target.value) || null }; render(); });
$('#finder').addEventListener('submit', e => { e.preventDefault(); st.text = $('#fText').value; render(); $('#catalog').scrollIntoView({ behavior: 'smooth' }); });
$('#fText').addEventListener('input', e => { st.text = e.target.value; render(); });
$('#sort').addEventListener('change', e => { st.sort = e.target.value; render(); });
$('#price').addEventListener('input', e => { const n = Number(e.target.value); st.maxPrice = n >= 1000 ? null : n; render(); });
$('#sold').addEventListener('change', e => { st.includeSold = e.target.checked; render(); });
$('#ft').addEventListener('click', e => { const a = $('#filters').classList.toggle('show'); e.currentTarget.setAttribute('aria-expanded', a); });
const resetAll = () => { Object.assign(st, { vehicle: { make: '', model: '', year: null }, text: '', categories: [], conditions: [], maxPrice: null, includeSold: false }); $('#fText').value = ''; $('#price').value = 1000; $('#sold').checked = false; fillFinder(); render(); };
$('#reset').addEventListener('click', resetAll);
document.addEventListener('change', e => {
  const t = e.target, tog = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
  if (t.dataset.cat) { st.categories = tog(st.categories, t.dataset.cat); render(); }
  if (t.dataset.cond) { st.conditions = tog(st.conditions, t.dataset.cond); render(); }
});
document.addEventListener('click', e => {
  const c = e.target.closest('.card'); if (c) return openPart(c.dataset.id);
  if (e.target.closest('#clrCar')) { st.vehicle = { make: '', model: '', year: null }; fillFinder(); return render(); }
  if (e.target.closest('#clrAll')) return resetAll();
  if (e.target.closest('#close') || e.target.id === 'scrim') return closePart();
  const step = e.target.closest('[data-step]'); if (step) return slideTo(curSlide() + Number(step.dataset.step));
  const go = e.target.closest('[data-go]'); if (go) return slideTo(Number(go.dataset.go));
});
document.addEventListener('scroll', e => {
  if (e.target.id !== 'slides') return;
  const i = curSlide(); document.querySelectorAll('.thumbs button').forEach((b, k) => b.setAttribute('aria-current', k === i));
}, true);
document.addEventListener('submit', e => {
  if (e.target.id !== 'ask') return; e.preventDefault();
  $('#askOut').innerHTML = `<div class="note">Demo only: this request was not sent. In the live site it goes to the shop by SMS and email. For now call ${PHONE_TXT}.</div>`;
});
document.addEventListener('keydown', e => {
  if (!document.body.classList.contains('open')) return;
  if (e.key === 'Escape') closePart();
  if (e.key === 'ArrowRight' && $('#slides')) slideTo(curSlide() + 1);
  if (e.key === 'ArrowLeft' && $('#slides')) slideTo(curSlide() - 1);
});
const route = () => { const h = location.hash; if (h.startsWith('#part-')) openPart(h.slice(6)); else if (document.body.classList.contains('open')) closePart(true); };
window.addEventListener('hashchange', route);

repo.init().then(() => {
  $('#sort').value = st.sort;
  const n = repo.parts.filter(p => p.availability === 'available').length;
  $('#heroCount').textContent = n + ' parts in stock';
  const t = source.generatedAt && new Date(source.generatedAt);
  $('#dataNote').textContent = source.mode === 'live'
    ? 'Live inventory' + (t && !isNaN(t) ? ' · updated ' + t.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '')
    : 'UI concept · sample data';
  window.MilaApp = { repo, st, openPart, drawn };
  document.dispatchEvent(new Event('mila:ready'));
  fillFinder(); render(); route();
}).catch(err => {
  $('#count').textContent = 'Could not load parts';
  $('#grid').innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(err.message)}</div>`;
});
}
