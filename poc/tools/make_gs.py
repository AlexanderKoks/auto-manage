import json, runpy, io, contextlib
with contextlib.redirect_stdout(io.StringIO()):
    g = runpy.run_path('/home/user/scripts/make_import.py')
rows, fits, V2, NEW = g['rows'], g['fits'], g['V2'], g['NEW']
pm = json.load(open('/tmp/photomap.json'))
P = lambda s: s  # already "Parts_Images/<folder>/<file>"
Q5RAW = 'Parts_Images/2009-2012 Audi Q5/WhatsApp Image 2026-12-08 at 7.43.40 AM.jpeg'
# Challenger photo sits in the VW folder; fixFolders() moves it, so point at its new place
CH_SRC = pm['r07-4.webp']
CH_DST = CH_SRC.replace('VW Audi 2.0T', '2015-2023 Dodge Challenger')
out = []
for r in rows:
    d = r['_demo']
    photos = [pm[f'{d}-{i}.webp'] for i in range(1, 6) if f'{d}-{i}.webp' in pm]
    if d == 'r03': photos.append(Q5RAW)
    photos = [CH_DST if p == CH_SRC else p for p in photos]
    o = {k: r[k] for k in V2 + NEW if r.get(k) not in ('', None) and not k.startswith('Photo') and k != 'AddedAt'}
    for i, p in enumerate(photos, 1): o[f'Photo{i}'] = p
    if f'{d}-diagram.webp' in pm: o['DiagramURL'] = pm[f'{d}-diagram.webp']
    o['AddedAt'] = '2026-12-08'
    out.append(o)
F = [{k: v for k, v in f.items() if v not in ('', None)} for f in fits]
M = [list(m[:7]) for m in g['MODELS']]
js = f'''/** @OnlyCurrentDoc */
/**
 * Mila Auto Parts — one-time import, 2026-12-08 (generated).
 * Open the sheet "Mila Auto Parts v2" → Extensions → Apps Script → paste this file → Save.
 *   1) Run importOne()  — adds 4 optional columns, the Models sheet and ONE part (Honda Civic) to test photos in AppSheet.
 *   2) If the photos show in AppSheet, run importAll() — adds the remaining parts and fitments.
 * Before importAll(): move "WhatsApp Image 2026-12-08 at 8.25.15 AM.jpeg" from Parts_Images/VW Audi 2.0T
 * to Parts_Images/2015-2023 Dodge Challenger (it is a Challenger photo). The script only touches this spreadsheet.
 * Re-running is safe: rows whose PartID already exists are skipped. import* functions never delete anything.
 *   removeSamples() — optional, deletes the template's sample rows p001/p002 and their examples.
 */
const NEW_PART_COLS = {json.dumps(NEW)};
const MODELS_HEAD = ['Make', 'Model', 'BodyStyle', 'Model3D', 'YearFrom', 'YearTo', 'Notes'];
const PARTS = {json.dumps(out, ensure_ascii=False, indent=1)};
const FITMENTS = {json.dumps(F, ensure_ascii=False, indent=1)};
const MODELS = {json.dumps(M, ensure_ascii=False)};

// Sheet content is English only. Old Russian values from the first template are translated in place.
const STATUS_EN = {{ 'New': 'Draft', 'Новая': 'Draft', 'Готова': 'Ready', 'Выставлена': 'Listed', 'Продана': 'Sold', 'Отправлена': 'Shipped' }};
const TEXT_EN = {{
  'ПРИМЕР — удалить': 'SAMPLE - delete', 'ПРИМЕР: проверить по каталогу': 'SAMPLE: check the catalog',
  'ПРИМЕР — необязательный лист: машины-доноры': 'SAMPLE - optional sheet: donor cars', 'PartName (подсказки)': 'PartName (suggestions)'
}};

function importOne() {{ run_(PARTS.slice(0, 1), []); }}

// Optional: removes the template's sample rows (p001, p002, f001, l001, SAMPLE VIN). Run only if you want them gone.
function removeSamples() {{
  const ss = book_();
  const plan = {{ Parts: ['PartID', ['p001', 'p002']], Fitments: ['FitmentID', ['f001']], Listings: ['ListingID', ['l001']], Vehicles: ['VIN', ['SAMPLE0000000001A']] }};
  let n = 0;
  Object.keys(plan).forEach(name => {{
    const sh = ss.getSheetByName(name); if (!sh || sh.getLastRow() < 2) return;
    const [col, ids] = plan[name];
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), k = head.indexOf(col);
    if (k < 0) return;
    const vals = sh.getRange(2, k + 1, sh.getLastRow() - 1, 1).getValues().flat().map(String);
    for (let i = vals.length - 1; i >= 0; i--) if (ids.indexOf(vals[i]) >= 0) {{ sh.deleteRow(i + 2); n++; }}
  }});
  Logger.log('Sample rows removed: ' + n);
  try {{ ss.toast('Sample rows removed: ' + n, 'Mila import', 8); }} catch (e) {{}}
}}

function book_() {{
  const ss = SpreadsheetApp.getActive();
  if (!ss) throw new Error('Open this script from the spreadsheet itself: Mila Auto Parts v2 → Extensions → Apps Script (a project created on script.google.com cannot see the sheet).');
  return ss;
}}
function importAll() {{ run_(PARTS, FITMENTS); }}

function run_(parts, fitments) {{
  const ss = book_();
  const sh = ss.getSheetByName('Parts');
  if (!sh) throw new Error('Sheet "Parts" not found');
  ensureColumns_(sh, NEW_PART_COLS);
  const translated = toEnglish_(ss);
  const added = appendByKey_(sh, 'PartID', parts.map(p => Object.assign({{}}, p, {{ AddedAt: new Date(p.AddedAt + 'T12:00:00') }})));
  const fsh = ss.getSheetByName('Fitments');
  const addedF = fitments.length && fsh ? appendByKey_(fsh, 'FitmentID', fitments) : 0;
  const addedM = upsertModels_(ss);
  SpreadsheetApp.flush();
  const msg = `Parts added: ${{added}}, fitments added: ${{addedF}}, models added: ${{addedM}}, cells translated: ${{translated}}`;
  Logger.log(msg);
  try {{ ss.toast(msg, 'Mila import', 8); }} catch (e) {{}}
}}

// Status columns: Russian -> English statuses; any cell: known Russian sample texts -> English.
// Only changed cells are written, so formulas elsewhere stay untouched. Sheet tabs are not renamed.
function toEnglish_(ss) {{
  let n = 0;
  ss.getSheets().forEach(sh => {{
    if (sh.getLastRow() < 1 || sh.getLastColumn() < 1) return;
    const vals = sh.getDataRange().getValues(), head = vals[0].map(String);
    vals.forEach((row, r) => row.forEach((v, c) => {{
      const t = String(v).trim();
      const en = (r > 0 && head[c] === 'Status' && STATUS_EN[t]) || TEXT_EN[t];
      if (en) {{ sh.getRange(r + 1, c + 1).setValue(en); n++; }}
    }}));
  }});
  return n;
}}

// add missing columns to the right of the header, keeping existing order (AppSheet: Regenerate structure afterwards)
function ensureColumns_(sh, cols) {{
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const missing = cols.filter(c => head.indexOf(c) < 0);
  if (missing.length) sh.getRange(1, head.length + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
}}

function appendByKey_(sh, keyCol, objs) {{
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const k = head.indexOf(keyCol);
  if (k < 0) throw new Error(`Column ${{keyCol}} not found in ${{sh.getName()}}`);
  const last = sh.getLastRow();
  const have = new Set(last > 1 ? sh.getRange(2, k + 1, last - 1, 1).getValues().flat().map(String) : []);
  const unknown = new Set();
  const rows = objs.filter(o => !have.has(String(o[keyCol]))).map(o => {{
    Object.keys(o).forEach(c => {{ if (head.indexOf(c) < 0) unknown.add(c); }});
    return head.map(h => (o[h] === undefined ? '' : o[h]));
  }});
  if (unknown.size) Logger.log('Skipped columns not in ' + sh.getName() + ': ' + [...unknown].join(', '));
  if (rows.length) sh.getRange(last + 1, 1, rows.length, head.length).setValues(rows);
  return rows.length;
}}

function upsertModels_(ss) {{
  let sh = ss.getSheetByName('Models');
  if (!sh) {{ sh = ss.insertSheet('Models'); sh.getRange(1, 1, 1, MODELS_HEAD.length).setValues([MODELS_HEAD]).setFontWeight('bold'); sh.setFrozenRows(1); }}
  const last = sh.getLastRow();
  const have = new Set(last > 1 ? sh.getRange(2, 1, last - 1, 2).getValues().map(r => (r[0] + '|' + r[1]).toLowerCase()) : []);
  const rows = MODELS.filter(m => !have.has((m[0] + '|' + m[1]).toLowerCase()));
  if (rows.length) sh.getRange(last + 1, 1, rows.length, MODELS_HEAD.length).setValues(rows);
  return rows.length;
}}

'''
open('/home/user/auto-manage/poc/import-2026-12-08.gs', 'w').write(js)
print(len(out), len(F), len(M))
for o in out: print(o['PartID'], o['Make'], o['Model'], o.get('Status'), sum(1 for k in o if k.startswith('Photo')), 'diag' if 'DiagramURL' in o else '')
