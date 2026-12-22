"""Build an AppSheet-ready import workbook for the v2 sheet from /tmp/realrows.json."""
import json, hashlib, datetime, os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter

src = json.load(open('/tmp/realrows.json'))
OUT = '/mnt/project-files/auto-manage/imports/mila-parts-import-2026-12-08.xlsx'
os.makedirs(os.path.dirname(OUT), exist_ok=True)

V2 = ['PartID', 'SKU', 'Title', 'Make', 'Model', 'YearFrom', 'YearTo', 'PartName', 'Position', 'OEMNumber',
      'Condition', 'Price', 'Status'] + [f'Photo{i}' for i in range(1, 11)] + \
     ['DonorVIN', 'Location', 'Notes', 'AddedBy', 'AddedAt', 'ListedAt', 'SoldAt']
NEW = ['Manufacturer', 'PartslinkNumber', 'TitleExtra', 'DiagramURL']
REQ = {'Make', 'Model', 'YearFrom', 'PartName', 'Photo1'}

# Per-part decisions for the import (differs from the demo snapshot on purpose:
# rows with blocking gaps go in as "Draft" so they stay hidden from the public catalog).
EXTRA = {
    'r01': dict(TitleExtra='', Status='Ready'),
    'r02': dict(TitleExtra='Black', Status='Draft'),
    'r03': dict(TitleExtra='', Status='Ready'),
    'r04': dict(TitleExtra='Black', Status='Ready'),
    'r05': dict(TitleExtra='', Status='Ready'),
    'r06': dict(TitleExtra='', Status='Draft'),
    'r07': dict(TitleExtra='', Status='Draft'),
    'r08': dict(TitleExtra='', Status='Ready'),
    'r09': dict(TitleExtra='Halogen', Status='Ready'),
}
NOTES = {
    'r01': 'Minor scratches. Uncertain: new or used? sedan or coupe?',
    'r02': 'No own photos yet. Years needed.',
    'r03': 'Price OBO (Best Offer). Label: AD Q5 09-17 FENDER. MPN 99C82R.',
    'r04': 'Mold marks YC-55-R, GZ.D195 R (not a part number). May fit 2015-2016 - to verify.',
    'r05': 'Housing marking 92303-D5, full OEM not visible.',
    'r06': 'Continental A2C82494100, dated 09.09.19.',
    'r07': '',
    'r08': 'Scratched - add a real photo of the scratches.',
    'r09': 'Halogen version (not LED, not Rogue Sport).',
}


def uid(pid):  # 8-hex id, same shape as AppSheet UNIQUEID()
    return hashlib.sha1(('mila-' + pid).encode()).hexdigest()[:8]


def title(r):  # proposed Title formula v2.1 (see sheet "Schema changes")
    t = str(r['YearFrom'])
    if r['YearTo'] not in ('', None) and r['YearTo'] != r['YearFrom']:
        t += f"-{r['YearTo']}"
    t += f" {r['Make']} {r['Model']}"
    if r['Position']:
        t += f" {r['Position']}"
    t += f" {r['PartName']}"
    if r['TitleExtra']:
        t += f" {r['TitleExtra']}"
    if r['OEMNumber']:
        t += f" OEM {r['OEMNumber']}"
    elif r['PartslinkNumber']:
        if r['Manufacturer']:
            t += f" {r['Manufacturer']}"
        t += f" {r['PartslinkNumber']}"
    return t.strip()


rows, idmap = [], {}
for s in src['rows']:
    pid = s['PartID']
    r = {k: '' for k in V2 + NEW}
    for k in V2 + NEW:
        if k in s and not k.startswith('Photo') and k != 'DiagramURL':
            r[k] = s[k]
    r.update(EXTRA[pid])
    r['Notes'] = NOTES[pid]
    r['PartID'] = uid(pid)
    idmap[pid] = r['PartID']
    r['SKU'] = f"{s['Make'][:3].upper()}-261208-{r['PartID'][-4:]}"
    r['AddedAt'] = datetime.date(2026, 12, 8)
    r['Title'] = title(r)
    r['_demo'] = pid
    rows.append(r)

fits = []
for f in src['fits']:
    fits.append(dict(FitmentID=uid(f['FitmentID']), PartID=idmap[f['PartID']], Make=f['Make'], Model=f['Model'],
                     YearFrom=f['YearFrom'], YearTo=f['YearTo'], Notes=f['Notes']))

ISSUES = [
    # (demo id, field, problem, action, priority)
    ('r02', 'Photo1', 'The Atlas folder holds copies of the Civic photos, the molding has no photos of its own', 'Photograph the molding and the label with the number', 'Blocks'),
    ('r02', 'YearFrom / YearTo', 'Years are not given', 'Take them from the label or by OEM 3CM8537189B9; check whether Atlas Cross Sport fits (row in Fitments)', 'Blocks'),
    ('r06', 'Model', '"2.0T TSI" is an engine, not a model', 'Give the main car (for example VW Tiguan), put the other models in Fitments', 'Blocks'),
    ('r06', 'YearFrom / Fitments', 'No years and no list of compatible cars', 'Look up by OEM 06F133062AG (eBay Fitment Plus suggests by number)', 'Blocks'),
    ('r06', 'Photos', 'The VW 2.0T folder holds a photo of the Challenger grille', 'Move the photo to the Challenger folder', 'Important'),
    ('r07', 'Price', 'No price given', 'Give a price', 'Blocks'),
    ('r07', 'Condition', 'Condition not given (set to Used)', 'Confirm', 'Important'),
    ('r04', 'Condition', 'Condition not given (set to Used)', 'Confirm', 'Important'),
    ('r04', 'YearTo / OEMNumber', 'YC-55-R is a mold mark, not a part number. 2016 may fit too (not sure)', 'Find the OEM number on the label, check the years', 'Nice to have'),
    ('r05', 'Condition', 'Condition not given (set to Used)', 'Confirm', 'Important'),
    ('r05', 'OEMNumber', 'The housing shows only part of the number, 92303-D5', 'Photograph the label with the full number', 'Nice to have'),
    ('r08', 'OEMNumber', '92101-DW looks like an incomplete number', 'Check the label, enter the full number', 'Important'),
    ('r08', 'Photos', 'Marked "Scratched", but no scratches are visible in the photo', 'Add a real photo of the scratches (protects against a "not as described" return)', 'Important'),
    ('r09', 'OEMNumber / Condition', 'No number and no condition (set to Used)', 'Photograph the label, confirm the condition', 'Important'),
    ('r09', 'Photos', 'The Rogue folder holds an Amazon screenshot (grape seed oil)', 'Remove from the folder', 'Important'),
    ('r01', 'Condition / Model', 'Unclear: new or used; sedan or coupe', 'Find out; if needed, put it in TitleExtra (Sedan)', 'Nice to have'),
    ('r01, r03', 'Title', 'These are aftermarket (Tong Yang, Gordon). The word "OEM" in the title would be wrong', 'The new Title formula adds OEM only when OEMNumber is filled in', 'Done'),
    ('r03', 'Price', 'Price 150 OBO', 'Turn on Best Offer on eBay; do not put OBO in the title', 'Done'),
    ('All', 'Photo1..10', 'The studio photos look AI-processed (different backgrounds and a stand with the logo)', 'Keep the nice photo first, but add 1-2 real unprocessed photos of the label and defects', 'Important'),
    ('All', 'Photo1..10', 'Photo paths are not imported (AppSheet has its own image folder)', 'Attach photos through the app form: open the part → Edit → Photo1…', 'Import step'),
]

SCHEMA = [
    ('Manufacturer', 'Text', 'no', 'Part manufacturer (Mopar, Continental, Tong Yang). Needed for aftermarket parts and the eBay Brand field'),
    ('PartslinkNumber', 'Text', 'no', 'Partslink number of aftermarket parts (HO1240181). Buyers and body shops search by it'),
    ('TitleExtra', 'Text', 'no', 'Important title words: Halogen, LED, Sedan, Black. Halogen and LED headlights are different parts'),
    ('DiagramURL', 'Image', 'no', 'A "where the part goes" diagram (5 parts already have one). The site shows it on the part card'),
]
FORMULA = '''CONCATENATE(
  [YearFrom],
  IF(AND(ISNOTBLANK([YearTo]), [YearTo] <> [YearFrom]), CONCATENATE("-", [YearTo]), ""),
  " ", [Make], " ", [Model],
  IF(ISNOTBLANK([Position]), CONCATENATE(" ", [Position]), ""),
  " ", [PartName],
  IF(ISNOTBLANK([TitleExtra]), CONCATENATE(" ", [TitleExtra]), ""),
  IFS(
    ISNOTBLANK([OEMNumber]), CONCATENATE(" OEM ", [OEMNumber]),
    ISNOTBLANK([PartslinkNumber]),
      CONCATENATE(IF(ISNOTBLANK([Manufacturer]), CONCATENATE(" ", [Manufacturer]), ""), " ", [PartslinkNumber])
  )
)'''

HOWTO = [
    'How to move this into the "Mila Auto Parts v2" sheet',
    '',
    '1. Make a copy of sheet v2 (File → Make a copy) in case you need to roll back.',
    '2. If you agree with the new columns: in the Parts sheet add 4 columns on the right with the exact names Manufacturer, PartslinkNumber, TitleExtra, DiagramURL.',
    '   In AppSheet: Data → Parts → Regenerate structure. Settings of the old columns usually survive, but this is not certain, so copy the app first (Manage → Copy app).',
    '   Then replace the App formula of Title with the one from the "Schema changes" sheet.',
    '3. Sheet "Parts (paste)": select rows 2-10, columns A:AD, Copy → in the Parts sheet of v2, first empty row, column A → Paste special → Values only.',
    '   If you added the new columns, paste AE:AH the same way.',
    '4. Sheet "Fitments (paste)" → sheet Fitments, also Values only.',
    '4b. Sheet "Models (new sheet)": create a Models sheet in v2 and paste it whole. AppSheet does not have to connect it; the site needs it.',
    '5. In the app: Sync. Parts with the status "Draft" (Atlas, throttle body, Challenger) do not reach the public site until the issues are fixed.',
    '6. Photos: open each part → Edit → attach Photo1… from the Parts_Images folders (Google Drive for desktop looks like a regular folder).',
    '',
    'What was filled in automatically and what is uncertain:',
    '- Condition "Used" is set where none was given (A3, Optima, Rogue, Challenger). Please check.',
    '- Q5 years come from the label (09-17); A3 has only 2015.',
    '- PartID has the UNIQUEID() format, SKU follows the formula from the guide (make-date-4 characters of the ID).',
    '- Title is computed with the new formula. If you do not add the columns, AppSheet recomputes Title with the old formula on edit.',
    '- Red cells: empty required fields.',
]

wb = Workbook()
hdr_font = Font(bold=True, color='FFFFFF')
fill_v2 = PatternFill('solid', fgColor='1F3A5F')
fill_new = PatternFill('solid', fgColor='2E7D32')
fill_miss = PatternFill('solid', fgColor='F8D7DA')
fill_warn = PatternFill('solid', fgColor='FFF3CD')
wrap = Alignment(wrap_text=True, vertical='top')


def header(ws, cols, fills):
    for i, (c, f) in enumerate(zip(cols, fills), 1):
        cell = ws.cell(row=1, column=i, value=c)
        cell.font = hdr_font
        cell.fill = f
    ws.freeze_panes = 'A2'


ws = wb.active
ws.title = 'Parts (paste)'
cols = V2 + NEW
header(ws, cols, [fill_v2] * len(V2) + [fill_new] * len(NEW))
for ri, r in enumerate(rows, 2):
    for ci, c in enumerate(cols, 1):
        v = r[c]
        cell = ws.cell(row=ri, column=ci, value=(v if v != '' else None))
        if c == 'AddedAt':
            cell.number_format = 'yyyy-mm-dd'
        if c in REQ and v in ('', None) and c != 'Photo1':
            cell.fill = fill_miss
        if c == 'Photo1':
            cell.fill = fill_warn
        if c == 'Price' and v in ('', None):
            cell.fill = fill_miss
widths = {'PartID': 10, 'SKU': 16, 'Title': 62, 'Make': 12, 'Model': 12, 'PartName': 20, 'Position': 16,
          'OEMNumber': 14, 'Notes': 50, 'Manufacturer': 13, 'PartslinkNumber': 15, 'TitleExtra': 11}
for ci, c in enumerate(cols, 1):
    ws.column_dimensions[get_column_letter(ci)].width = widths.get(c, 9)
# helper column far right: title length (not for pasting)
lc = len(cols) + 2
ws.cell(row=1, column=lc, value='LEN(Title) - do not paste').font = Font(bold=True)
for ri in range(2, len(rows) + 2):
    ws.cell(row=ri, column=lc, value=f'=LEN(C{ri})')
ws.cell(row=1, column=lc + 1, value='Demo ID').font = Font(bold=True)
for ri, r in enumerate(rows, 2):
    ws.cell(row=ri, column=lc + 1, value=r['_demo'])

ws2 = wb.create_sheet('Fitments (paste)')
fc = ['FitmentID', 'PartID', 'Make', 'Model', 'YearFrom', 'YearTo', 'Notes']
header(ws2, fc, [fill_v2] * len(fc))
for ri, f in enumerate(fits, 2):
    for ci, c in enumerate(fc, 1):
        v = f[c]
        cell = ws2.cell(row=ri, column=ci, value=(v if v != '' else None))
        if c == 'YearFrom' and v in ('', None):
            cell.fill = fill_miss
for ci, w in enumerate([11, 11, 12, 20, 9, 9, 30], 1):
    ws2.column_dimensions[get_column_letter(ci)].width = w

ws3 = wb.create_sheet('Issues')
ic = ['Part (demo ID)', 'Field', 'Issue', 'What to do', 'Priority']
header(ws3, ic, [fill_v2] * len(ic))
pfill = {'Blocks': fill_miss, 'Important': fill_warn}
for ri, it in enumerate(ISSUES, 2):
    for ci, v in enumerate(it, 1):
        cell = ws3.cell(row=ri, column=ci, value=v)
        cell.alignment = wrap
    if it[4] in pfill:
        ws3.cell(row=ri, column=5).fill = pfill[it[4]]
for ci, w in enumerate([14, 18, 52, 58, 12], 1):
    ws3.column_dimensions[get_column_letter(ci)].width = w

ws4 = wb.create_sheet('Schema changes')
sc = ['New column (Parts)', 'Type', 'Required', 'Why']
header(ws4, sc, [fill_new] * len(sc))
for ri, it in enumerate(SCHEMA, 2):
    for ci, v in enumerate(it, 1):
        ws4.cell(row=ri, column=ci, value=v).alignment = wrap
r0 = len(SCHEMA) + 3
ws4.cell(row=r0, column=1, value='Title: new App formula').font = Font(bold=True)
ws4.cell(row=r0 + 1, column=1, value=FORMULA).alignment = wrap
ws4.merge_cells(start_row=r0 + 1, start_column=1, end_row=r0 + 1, end_column=4)
ws4.row_dimensions[r0 + 1].height = 190
ws4.cell(row=r0 + 3, column=1, value='Old rows do not break: empty new columns are simply left out of the title.')
for ci, w in enumerate([22, 10, 12, 80], 1):
    ws4.column_dimensions[get_column_letter(ci)].width = w

ws5 = wb.create_sheet('How to import')
for ri, line in enumerate(HOWTO, 1):
    c = ws5.cell(row=ri, column=1, value=line)
    if ri == 1:
        c.font = Font(bold=True, size=13)
ws5.column_dimensions['A'].width = 140
wb.move_sheet('How to import', offset=-4)
wb.active = 0

MODELS = [('Honda','Civic','Sedan','',2012,2015,'Civic of these years also came as a coupe: add a separate row if needed'),
          ('Volkswagen','Atlas','SUV','','','',''),('Volkswagen','Atlas Cross Sport','SUV','','','',''),
          ('Audi','Q5','SUV','','','',''),('Audi','A3','Sedan','','','','A3 also came as a Sportback (Hatchback)'),
          ('Kia','Optima','Sedan','','','',''),('Dodge','Challenger','Coupe','','','',''),
          ('Kia','Sportage','SUV','','','',''),('Nissan','Rogue','SUV','','','','')]
ws6 = wb.create_sheet('Models (new sheet)')
mc = ['Make', 'Model', 'BodyStyle', 'Model3D', 'YearFrom', 'YearTo', 'Notes']
header(ws6, mc, [fill_new] * len(mc))
for ri, r in enumerate(MODELS, 2):
    for ci, v in enumerate(r, 1):
        ws6.cell(row=ri, column=ci, value=(v if v != '' else None))
for ci, w in enumerate([14, 20, 11, 18, 9, 9, 60], 1):
    ws6.column_dimensions[get_column_letter(ci)].width = w
r0 = len(MODELS) + 3
for i, t in enumerate([
    'New sheet in v2: one row per car model (not per part). The site takes the body style for 3D from here.',
    'BodyStyle: Sedan, SUV, Truck, Coupe (have a 3D body) or Hatchback, Van, Wagon (shown as the closest body for now).',
    'Model3D: path to a custom 3D file of the model, if any (only C300 for now). YearFrom/YearTo: if generations have different bodies.',
    'Models without a row here also show in 3D, but as a sedan with a "body style not set" caption.',
    'The throttle body (Model = 2.0T TSI) is not listed here: first change Model to a car.']):
    ws6.cell(row=r0 + i, column=1, value=t)

wb.save(OUT)
for r in rows:
    print(len(r['Title']), r['Status'], r['Title'])
print(OUT)
