/**
 * Mila Auto Parts: public read-only API for the website (Apps Script Web App).
 *
 * A separate standalone Apps Script project (script.google.com -> New project), not the import script:
 * Google does not give a Web App the "active" spreadsheet, so this script opens the sheet by id.
 *
 * The website never reads the sheet. It calls the Vercel functions /api/parts and /api/img, which call this
 * Web App and keep the answer on Vercel's CDN. So:
 *
 *   GET <webapp>?view=public  -> {generatedAt, parts, fitments, models} with sheet column names,
 *                                only public statuses (Ready, Listed, Sold, Shipped), only public columns.
 *   GET <webapp>?img=<fileId> -> {mime, b64}: one photo, and only a photo of a part that is public right now.
 *
 * Photos stay private in Drive. This script does not change any sharing. Photo bytes go through
 * this script once and then live on Vercel's CDN, so visitors never hit Drive directly
 * (Drive rate-limits pages that hotlink many images).
 *
 * Never returned: DonorVIN, Location, Notes, AddedBy, ListedAt, SoldAt, IsDemo, Models.Notes, Draft rows.
 * Fitments.Notes IS shown on the site (e.g. "Sedan only"), so keep it customer-facing.
 *
 * Setup (details in poc/live-site-setup.md):
 *   1. Run apiWarmUp() once from the editor: Google asks for access, then the log shows what the site will get.
 *   2. Deploy -> New deployment -> type Web app. Execute as: Me. Who has access: Anyone. Copy the /exec URL.
 *   After you edit this file: Deploy -> Manage deployments -> pencil -> Version: New version. The URL stays the same.
 */

const MILA_API = {
  SHEET_ID: '1tiqN6YiVLhAjQqXxcaOWM1W_0M6E1D8c-vt4-hXjBeI', // "Mila Auto Parts v2"; script property SHEET_ID overrides it
  PUBLIC_STATUS: ['Ready', 'Listed', 'Sold', 'Shipped'],
  PART_COLS: ['PartID', 'SKU', 'Title', 'Make', 'Model', 'YearFrom', 'YearTo', 'PartName', 'Position', 'TitleExtra',
    'OEMNumber', 'Manufacturer', 'PartslinkNumber', 'Condition', 'Price', 'Status', 'AddedAt'],
  PHOTO_COLS: ['Photo1', 'Photo2', 'Photo3', 'Photo4', 'Photo5', 'Photo6', 'Photo7', 'Photo8', 'Photo9', 'Photo10', 'DiagramURL'],
  FIT_COLS: ['PartID', 'Make', 'Model', 'YearFrom', 'YearTo', 'Notes'],
  MODEL_COLS: ['Make', 'Model', 'BodyStyle', 'Model3D', 'YearFrom', 'YearTo'],
  CACHE_SEC: 60,            // how long one built answer is reused
  NOT_FOUND_SEC: 600,       // a photo path that is not in Drive is retried after 10 minutes
  CHUNK: 30000,             // CacheService keeps at most 100 KB per key
  LOOKUPS_PER_CALL: 40,     // new Drive path lookups per web request; the rest are done on the next request
  IMG_TYPES: /^image\/(jpeg|png|webp|gif|avif)$/,
  MAX_IMG_BYTES: 4 * 1024 * 1024
};

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.img) return apiOut_(apiImage_(String(p.img)));
    return apiOut_(apiPublic_());
  } catch (err) {
    console.error(err && err.stack || err);
    return apiOut_({ error: String(err && err.message || err) });
  }
}

/** Run once from the editor (select apiWarmUp, press Run). Logs what the site will get. */
function apiWarmUp() {
  apiCacheDrop_('pub');
  const out = apiBuild_(Infinity);
  const json = JSON.stringify(out.data);
  apiCachePut_('pub', json);
  const photos = (json.match(/"gdrive:/g) || []).length;
  Logger.log('Public parts: %s of %s rows. Photos found: %s. Fitments: %s. Models: %s.',
    out.data.parts.length, out.rows, photos, out.data.fitments.length, out.data.models.length);
  if (out.missing.length) Logger.log('Photo paths NOT found in Drive (fix the path or re-upload in AppSheet):\n' + out.missing.join('\n'));
  if (out.hidden.length) Logger.log('Hidden from the site (status is not Ready/Listed/Sold/Shipped): ' + out.hidden.join(', '));
}

/** If a photo file was replaced or moved, run this, then apiWarmUp(). */
function apiResetPhotoCache() {
  const props = PropertiesService.getScriptProperties(), all = props.getProperties();
  Object.keys(all).forEach(function (k) { if (k.indexOf('ph:') === 0) props.deleteProperty(k); });
  apiCacheDrop_('pub');
  Logger.log('Photo cache cleared.');
}

function apiPublic_() {
  const hit = apiCacheGet_('pub');
  if (hit) return hit;
  const out = apiBuild_(MILA_API.LOOKUPS_PER_CALL);
  const json = JSON.stringify(out.data);
  if (out.complete) apiCachePut_('pub', json); // an answer with photos still to look up is not cached
  return json;
}

function apiImage_(id) {
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(id)) throw new Error('Bad photo id');
  // Only files that the public answer itself points to. Any other file in Drive is refused.
  if (apiPublic_().indexOf('"gdrive:' + id + '"') < 0) throw new Error('Photo not found');
  const blob = DriveApp.getFileById(id).getBlob(), mime = blob.getContentType();
  if (!MILA_API.IMG_TYPES.test(mime)) throw new Error('Not a web image: ' + mime);
  const bytes = blob.getBytes();
  if (bytes.length > MILA_API.MAX_IMG_BYTES) throw new Error('Photo is larger than 4 MB');
  return { mime: mime, b64: Utilities.base64Encode(bytes) };
}

function apiBuild_(lookups) {
  const ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID') || MILA_API.SHEET_ID);
  const tz = ss.getSpreadsheetTimeZone();
  const rows = apiRows_(ss, 'Parts', tz), ctx = apiPhotoCtx_(ss, lookups);
  const parts = [], ids = {}, hidden = [];
  rows.forEach(function (r) {
    const id = String(r.PartID || '').trim(), status = String(r.Status || '').trim();
    if (!id) return;
    if (MILA_API.PUBLIC_STATUS.indexOf(status) < 0) { hidden.push(id + ' (' + (status || 'empty') + ')'); return; }
    const o = apiPick_(r, MILA_API.PART_COLS);
    o.PartID = id; o.Status = status;
    MILA_API.PHOTO_COLS.forEach(function (c) { const v = apiPhoto_(r[c], ctx); if (v) o[c] = v; });
    ids[id] = true; parts.push(o);
  });
  const fitments = apiRows_(ss, 'Fitments', tz)
    .filter(function (f) { return ids[String(f.PartID || '').trim()]; })
    .map(function (f) { return apiPick_(f, MILA_API.FIT_COLS); });
  const models = apiRows_(ss, 'Models', tz)
    .filter(function (m) { return m.Make && m.Model; })
    .map(function (m) { return apiPick_(m, MILA_API.MODEL_COLS); });
  ctx.save();
  return {
    complete: !ctx.pending, rows: rows.length, hidden: hidden, missing: ctx.missingPaths,
    data: { generatedAt: new Date().toISOString(), parts: parts, fitments: fitments, models: models }
  };
}

// Sheet -> array of {header: value}. Header names are the contract, so column order does not matter.
function apiRows_(ss, name, tz) {
  const sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  const v = sh.getDataRange().getValues(), head = v[0].map(function (h) { return String(h).trim(); });
  const out = [];
  for (let i = 1; i < v.length; i++) {
    if (v[i].every(function (x) { return x === '' || x === null; })) continue;
    const o = {};
    head.forEach(function (h, j) {
      if (!h) return;
      const x = v[i][j];
      o[h] = x instanceof Date ? Utilities.formatDate(x, tz, "yyyy-MM-dd'T'HH:mm:ss") : x;
    });
    out.push(o);
  }
  return out;
}

function apiPick_(r, cols) {
  const o = {};
  cols.forEach(function (c) {
    let v = r[c];
    if (typeof v === 'string') v = v.trim();
    if (v !== '' && v !== null && v !== undefined) o[c] = v;
  });
  return o;
}

// ---- photos: AppSheet path "Parts_Images/<folder>/<file>" -> Drive file id, remembered in script properties

function apiPhotoCtx_(ss, lookups) {
  const props = PropertiesService.getScriptProperties();
  let root = null;
  return {
    lookups: lookups, pending: false, missingPaths: [], folders: {}, fresh: {},
    known: props.getProperties(), cache: CacheService.getScriptCache(),
    roots: function () {
      if (!root) {
        const it = DriveApp.getFileById(ss.getId()).getParents(), home = DriveApp.getRootFolder();
        root = [it.hasNext() ? it.next() : home];
        if (root[0].getId() !== home.getId()) root.push(home); // AppSheet paths are relative to the sheet's folder
      }
      return root;
    },
    save: function () { if (Object.keys(this.fresh).length) props.setProperties(this.fresh, false); }
  };
}

function apiPhoto_(value, ctx) {
  const v = String(value === null || value === undefined ? '' : value).trim();
  if (!v) return '';
  if (/^https:\/\//i.test(v)) return v; // already a public web address
  const key = 'ph:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, v, Utilities.Charset.UTF_8));
  if (ctx.known[key]) return 'gdrive:' + ctx.known[key];
  if (ctx.cache.get('nf:' + key)) { ctx.missingPaths.push(v); return ''; }
  if (ctx.lookups <= 0) { ctx.pending = true; return ''; }
  ctx.lookups--;
  const file = apiFindFile_(v, ctx);
  if (!file) { ctx.cache.put('nf:' + key, '1', MILA_API.NOT_FOUND_SEC); ctx.missingPaths.push(v); return ''; }
  ctx.known[key] = ctx.fresh[key] = file.getId();
  return 'gdrive:' + file.getId();
}

function apiFindFile_(path, ctx) {
  const segs = path.replace(/\\/g, '/').split('/').filter(function (s) { return s && s !== '.'; });
  const name = segs.pop(), roots = ctx.roots();
  for (let r = 0; r < roots.length; r++) {
    let folder = roots[r], key = roots[r].getId();
    for (let i = 0; i < segs.length && folder; i++) {
      key += '/' + segs[i];
      if (!(key in ctx.folders)) ctx.folders[key] = apiFirst_(folder.getFoldersByName(segs[i]));
      folder = ctx.folders[key];
    }
    const file = folder && apiFirst_(folder.getFilesByName(name));
    if (file) return file;
  }
  return null;
}

function apiFirst_(it) {
  while (it.hasNext()) { const x = it.next(); if (!x.isTrashed()) return x; }
  return null;
}

// ---- output and cache

function apiOut_(body) {
  return ContentService.createTextOutput(typeof body === 'string' ? body : JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}

function apiCachePut_(name, text) {
  const n = Math.max(1, Math.ceil(text.length / MILA_API.CHUNK)), o = {};
  for (let i = 0; i < n; i++) o[name + ':' + i] = text.substr(i * MILA_API.CHUNK, MILA_API.CHUNK);
  o[name + ':n'] = String(n);
  CacheService.getScriptCache().putAll(o, MILA_API.CACHE_SEC);
}

function apiCacheGet_(name) {
  const c = CacheService.getScriptCache(), n = Number(c.get(name + ':n'));
  if (!n) return null;
  const keys = [];
  for (let i = 0; i < n; i++) keys.push(name + ':' + i);
  const got = c.getAll(keys);
  let s = '';
  for (let i = 0; i < n; i++) { if (typeof got[keys[i]] !== 'string') return null; s += got[keys[i]]; }
  return s;
}

function apiCacheDrop_(name) { CacheService.getScriptCache().remove(name + ':n'); }
