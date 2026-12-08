/** @OnlyCurrentDoc */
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
const NEW_PART_COLS = ["Manufacturer", "PartslinkNumber", "TitleExtra", "DiagramURL"];
const MODELS_HEAD = ['Make', 'Model', 'BodyStyle', 'Model3D', 'YearFrom', 'YearTo', 'Notes'];
const PARTS = [
 {
  "PartID": "1a2d6fb0",
  "SKU": "HON-261208-6fb0",
  "Title": "2012-2015 Honda Civic Front Left Fender Tong Yang HO1240181",
  "Make": "Honda",
  "Model": "Civic",
  "YearFrom": 2012,
  "YearTo": 2015,
  "PartName": "Fender",
  "Position": "Front Left",
  "Condition": "Used",
  "Price": 110,
  "Status": "Ready",
  "Notes": "Minor scratches. Uncertain: new or used? sedan or coupe?",
  "Manufacturer": "Tong Yang",
  "PartslinkNumber": "HO1240181",
  "Photo1": "Parts_Images/2012-2015 Honda Civic/WhatsApp Image 2026-12-08 at 7.27.33 AM.jpeg",
  "Photo2": "Parts_Images/2012-2015 Honda Civic/WhatsApp Image 2026-12-08 at 7.27.32 AM.jpeg",
  "Photo3": "Parts_Images/2012-2015 Honda Civic/WhatsApp Image 2026-12-08 at 7.27.33 AM (1).jpeg",
  "DiagramURL": "Parts_Images/2012-2015 Honda Civic/WhatsApp Image 2026-12-08 at 7.27.33 AM (2).jpeg",
  "AddedAt": "2026-12-08"
 },
 {
  "PartID": "b6f197f9",
  "SKU": "VOL-261208-97f9",
  "Title": "Volkswagen Atlas Front Right Wheel Arch Molding Black OEM 3CM8537189B9",
  "Make": "Volkswagen",
  "Model": "Atlas",
  "PartName": "Wheel Arch Molding",
  "Position": "Front Right",
  "OEMNumber": "3CM8537189B9",
  "Condition": "New",
  "Price": 55,
  "Status": "Draft",
  "Notes": "No own photos yet. Years needed.",
  "TitleExtra": "Black",
  "AddedAt": "2026-12-08"
 },
 {
  "PartID": "44e8072c",
  "SKU": "AUD-261208-072c",
  "Title": "2009-2017 Audi Q5 Front Right Fender Gordon AU1241122",
  "Make": "Audi",
  "Model": "Q5",
  "YearFrom": 2009,
  "YearTo": 2017,
  "PartName": "Fender",
  "Position": "Front Right",
  "Condition": "New",
  "Price": 150,
  "Status": "Ready",
  "Notes": "Price OBO (Best Offer). Label: AD Q5 09-17 FENDER. MPN 99C82R.",
  "Manufacturer": "Gordon",
  "PartslinkNumber": "AU1241122",
  "Photo1": "Parts_Images/2009-2012 Audi Q5/WhatsApp Image 2026-12-08 at 7.43.30 AM.jpeg",
  "Photo2": "Parts_Images/2009-2012 Audi Q5/WhatsApp Image 2026-12-08 at 7.43.40 AM (1).jpeg",
  "Photo3": "Parts_Images/2009-2012 Audi Q5/WhatsApp Image 2026-12-08 at 7.43.41 AM.jpeg",
  "Photo4": "Parts_Images/2009-2012 Audi Q5/WhatsApp Image 2026-12-08 at 7.43.39 AM.jpeg",
  "Photo5": "Parts_Images/2009-2012 Audi Q5/WhatsApp Image 2026-12-08 at 7.43.40 AM.jpeg",
  "AddedAt": "2026-12-08"
 },
 {
  "PartID": "c737ad25",
  "SKU": "AUD-261208-ad25",
  "Title": "2015 Audi A3 Front Right Lower Bumper Grille Black",
  "Make": "Audi",
  "Model": "A3",
  "YearFrom": 2015,
  "YearTo": 2015,
  "PartName": "Lower Bumper Grille",
  "Position": "Front Right",
  "Condition": "Used",
  "Price": 25,
  "Status": "Ready",
  "Notes": "Mold marks YC-55-R, GZ.D195 R (not a part number). May fit 2015-2016 - to verify.",
  "TitleExtra": "Black",
  "Photo1": "Parts_Images/2015 Audi A3/WhatsApp Image 2026-12-08 at 7.53.16 AM.jpeg",
  "Photo2": "Parts_Images/2015 Audi A3/WhatsApp Image 2026-12-08 at 7.53.17 AM.jpeg",
  "AddedAt": "2026-12-08"
 },
 {
  "PartID": "dd5800a3",
  "SKU": "KIA-261208-00a3",
  "Title": "2019-2020 Kia Optima Front Left Turn Signal Light",
  "Make": "Kia",
  "Model": "Optima",
  "YearFrom": 2019,
  "YearTo": 2020,
  "PartName": "Turn Signal Light",
  "Position": "Front Left",
  "Condition": "Used",
  "Price": 55,
  "Status": "Ready",
  "Notes": "Housing marking 92303-D5, full OEM not visible.",
  "Photo1": "Parts_Images/2019-2020 Kia Optima/WhatsApp Image 2026-12-08 at 8.21.54 AM.jpeg",
  "Photo2": "Parts_Images/2019-2020 Kia Optima/WhatsApp Image 2026-12-08 at 8.21.54 AM (1).jpeg",
  "DiagramURL": "Parts_Images/2019-2020 Kia Optima/WhatsApp Image 2026-12-08 at 8.21.54 AM (2).jpeg",
  "AddedAt": "2026-12-08"
 },
 {
  "PartID": "cf61ce6e",
  "SKU": "VOL-261208-ce6e",
  "Title": "Volkswagen 2.0T TSI Throttle Body OEM 06F133062AG",
  "Make": "Volkswagen",
  "Model": "2.0T TSI",
  "PartName": "Throttle Body",
  "OEMNumber": "06F133062AG",
  "Condition": "Used",
  "Price": 65,
  "Status": "Draft",
  "Notes": "Continental A2C82494100, dated 09.09.19.",
  "Manufacturer": "Continental",
  "Photo1": "Parts_Images/VW Audi 2.0T/WhatsApp Image 2026-12-08 at 8.25.14 AM (1).jpeg",
  "Photo2": "Parts_Images/VW Audi 2.0T/WhatsApp Image 2026-12-08 at 8.25.14 AM.jpeg",
  "AddedAt": "2026-12-08"
 },
 {
  "PartID": "e287f27b",
  "SKU": "DOD-261208-f27b",
  "Title": "2015-2023 Dodge Challenger Center Hood Scoop Grille OEM 68184348AH",
  "Make": "Dodge",
  "Model": "Challenger",
  "YearFrom": 2015,
  "YearTo": 2023,
  "PartName": "Hood Scoop Grille",
  "Position": "Center",
  "OEMNumber": "68184348AH",
  "Condition": "Used",
  "Status": "Draft",
  "Manufacturer": "Mopar",
  "Photo1": "Parts_Images/2015-2023 Dodge Challenger/WhatsApp Image 2026-12-08 at 8.28.14 AM.jpeg",
  "Photo2": "Parts_Images/2015-2023 Dodge Challenger/WhatsApp Image 2026-12-08 at 8.28.14 AM (1).jpeg",
  "Photo3": "Parts_Images/2015-2023 Dodge Challenger/WhatsApp Image 2026-12-08 at 8.28.14 AM (2).jpeg",
  "Photo4": "Parts_Images/2015-2023 Dodge Challenger/WhatsApp Image 2026-12-08 at 8.25.15 AM.jpeg",
  "DiagramURL": "Parts_Images/2015-2023 Dodge Challenger/WhatsApp Image 2026-12-08 at 8.28.14 AM (3).jpeg",
  "AddedAt": "2026-12-08"
 },
 {
  "PartID": "4911f03c",
  "SKU": "KIA-261208-f03c",
  "Title": "2023-2025 Kia Sportage Left Driver Side Headlight OEM 92101-DW",
  "Make": "Kia",
  "Model": "Sportage",
  "YearFrom": 2023,
  "YearTo": 2025,
  "PartName": "Headlight",
  "Position": "Left Driver Side",
  "OEMNumber": "92101-DW",
  "Condition": "Used",
  "Price": 220,
  "Status": "Ready",
  "Notes": "Scratched - add a real photo of the scratches.",
  "Photo1": "Parts_Images/2023-2025 Kia Sportage/WhatsApp Image 2026-12-08 at 8.32.36 AM.jpeg",
  "DiagramURL": "Parts_Images/2023-2025 Kia Sportage/WhatsApp Image 2026-12-08 at 8.32.36 AM (1).jpeg",
  "AddedAt": "2026-12-08"
 },
 {
  "PartID": "e1b2d9a6",
  "SKU": "NIS-261208-d9a6",
  "Title": "2017-2019 Nissan Rogue Left Driver Side Headlight Halogen",
  "Make": "Nissan",
  "Model": "Rogue",
  "YearFrom": 2017,
  "YearTo": 2019,
  "PartName": "Headlight",
  "Position": "Left Driver Side",
  "Condition": "Used",
  "Price": 65,
  "Status": "Ready",
  "Notes": "Halogen version (not LED, not Rogue Sport).",
  "TitleExtra": "Halogen",
  "Photo1": "Parts_Images/2017-2019 Nissan Rogue/WhatsApp Image 2026-12-08 at 8.37.31 AM.jpeg",
  "Photo2": "Parts_Images/2017-2019 Nissan Rogue/WhatsApp Image 2026-12-08 at 8.37.32 AM.jpeg",
  "DiagramURL": "Parts_Images/2017-2019 Nissan Rogue/WhatsApp Image 2026-12-08 at 8.37.32 AM (1).jpeg",
  "AddedAt": "2026-12-08"
 }
];
const FITMENTS = [
 {
  "FitmentID": "c43fdca3",
  "PartID": "b6f197f9",
  "Make": "Volkswagen",
  "Model": "Atlas Cross Sport",
  "Notes": "years to confirm"
 },
 {
  "FitmentID": "091c7bfc",
  "PartID": "cf61ce6e",
  "Make": "Audi",
  "Model": "2.0T TFSI",
  "Notes": "list exact models"
 }
];
const MODELS = [["Honda", "Civic", "Sedan", "", 2012, 2015, "Civic of these years also came as a coupe: add a separate row if needed"], ["Volkswagen", "Atlas", "SUV", "", "", "", ""], ["Volkswagen", "Atlas Cross Sport", "SUV", "", "", "", ""], ["Audi", "Q5", "SUV", "", "", "", ""], ["Audi", "A3", "Sedan", "", "", "", "A3 also came as a Sportback (Hatchback)"], ["Kia", "Optima", "Sedan", "", "", "", ""], ["Dodge", "Challenger", "Coupe", "", "", "", ""], ["Kia", "Sportage", "SUV", "", "", "", ""], ["Nissan", "Rogue", "SUV", "", "", "", ""]];

// Sheet content is English only. Old Russian values from the first template are translated in place.
const STATUS_EN = { 'New': 'Draft', 'Новая': 'Draft', 'Готова': 'Ready', 'Выставлена': 'Listed', 'Продана': 'Sold', 'Отправлена': 'Shipped' };
const TEXT_EN = {
  'ПРИМЕР — удалить': 'SAMPLE - delete', 'ПРИМЕР: проверить по каталогу': 'SAMPLE: check the catalog',
  'ПРИМЕР — необязательный лист: машины-доноры': 'SAMPLE - optional sheet: donor cars', 'PartName (подсказки)': 'PartName (suggestions)'
};

function importOne() { run_(PARTS.slice(0, 1), []); }

// Optional: removes the template's sample rows (p001, p002, f001, l001, SAMPLE VIN). Run only if you want them gone.
function removeSamples() {
  const ss = book_();
  const plan = { Parts: ['PartID', ['p001', 'p002']], Fitments: ['FitmentID', ['f001']], Listings: ['ListingID', ['l001']], Vehicles: ['VIN', ['SAMPLE0000000001A']] };
  let n = 0;
  Object.keys(plan).forEach(name => {
    const sh = ss.getSheetByName(name); if (!sh || sh.getLastRow() < 2) return;
    const [col, ids] = plan[name];
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), k = head.indexOf(col);
    if (k < 0) return;
    const vals = sh.getRange(2, k + 1, sh.getLastRow() - 1, 1).getValues().flat().map(String);
    for (let i = vals.length - 1; i >= 0; i--) if (ids.indexOf(vals[i]) >= 0) { sh.deleteRow(i + 2); n++; }
  });
  Logger.log('Sample rows removed: ' + n);
  try { ss.toast('Sample rows removed: ' + n, 'Mila import', 8); } catch (e) {}
}

function book_() {
  const ss = SpreadsheetApp.getActive();
  if (!ss) throw new Error('Open this script from the spreadsheet itself: Mila Auto Parts v2 → Extensions → Apps Script (a project created on script.google.com cannot see the sheet).');
  return ss;
}
function importAll() { run_(PARTS, FITMENTS); }

function run_(parts, fitments) {
  const ss = book_();
  const sh = ss.getSheetByName('Parts');
  if (!sh) throw new Error('Sheet "Parts" not found');
  ensureColumns_(sh, NEW_PART_COLS);
  const translated = toEnglish_(ss);
  const added = appendByKey_(sh, 'PartID', parts.map(p => Object.assign({}, p, { AddedAt: new Date(p.AddedAt + 'T12:00:00') })));
  const fsh = ss.getSheetByName('Fitments');
  const addedF = fitments.length && fsh ? appendByKey_(fsh, 'FitmentID', fitments) : 0;
  const addedM = upsertModels_(ss);
  SpreadsheetApp.flush();
  const msg = `Parts added: ${added}, fitments added: ${addedF}, models added: ${addedM}, cells translated: ${translated}`;
  Logger.log(msg);
  try { ss.toast(msg, 'Mila import', 8); } catch (e) {}
}

// Status columns: Russian -> English statuses; any cell: known Russian sample texts -> English.
// Only changed cells are written, so formulas elsewhere stay untouched. Sheet tabs are not renamed.
function toEnglish_(ss) {
  let n = 0;
  ss.getSheets().forEach(sh => {
    if (sh.getLastRow() < 1 || sh.getLastColumn() < 1) return;
    const vals = sh.getDataRange().getValues(), head = vals[0].map(String);
    vals.forEach((row, r) => row.forEach((v, c) => {
      const t = String(v).trim();
      const en = (r > 0 && head[c] === 'Status' && STATUS_EN[t]) || TEXT_EN[t];
      if (en) { sh.getRange(r + 1, c + 1).setValue(en); n++; }
    }));
  });
  return n;
}

// add missing columns to the right of the header, keeping existing order (AppSheet: Regenerate structure afterwards)
function ensureColumns_(sh, cols) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const missing = cols.filter(c => head.indexOf(c) < 0);
  if (missing.length) sh.getRange(1, head.length + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
}

function appendByKey_(sh, keyCol, objs) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const k = head.indexOf(keyCol);
  if (k < 0) throw new Error(`Column ${keyCol} not found in ${sh.getName()}`);
  const last = sh.getLastRow();
  const have = new Set(last > 1 ? sh.getRange(2, k + 1, last - 1, 1).getValues().flat().map(String) : []);
  const unknown = new Set();
  const rows = objs.filter(o => !have.has(String(o[keyCol]))).map(o => {
    Object.keys(o).forEach(c => { if (head.indexOf(c) < 0) unknown.add(c); });
    return head.map(h => (o[h] === undefined ? '' : o[h]));
  });
  if (unknown.size) Logger.log('Skipped columns not in ' + sh.getName() + ': ' + [...unknown].join(', '));
  if (rows.length) sh.getRange(last + 1, 1, rows.length, head.length).setValues(rows);
  return rows.length;
}

function upsertModels_(ss) {
  let sh = ss.getSheetByName('Models');
  if (!sh) { sh = ss.insertSheet('Models'); sh.getRange(1, 1, 1, MODELS_HEAD.length).setValues([MODELS_HEAD]).setFontWeight('bold'); sh.setFrozenRows(1); }
  const last = sh.getLastRow();
  const have = new Set(last > 1 ? sh.getRange(2, 1, last - 1, 2).getValues().map(r => (r[0] + '|' + r[1]).toLowerCase()) : []);
  const rows = MODELS.filter(m => !have.has((m[0] + '|' + m[1]).toLowerCase()));
  if (rows.length) sh.getRange(last + 1, 1, rows.length, MODELS_HEAD.length).setValues(rows);
  return rows.length;
}

