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
# rows with blocking gaps go in as "Новая" so they stay hidden from the public catalog).
EXTRA = {
    'r01': dict(TitleExtra='', Status='Готова'),
    'r02': dict(TitleExtra='Black', Status='Новая'),
    'r03': dict(TitleExtra='', Status='Готова'),
    'r04': dict(TitleExtra='Black', Status='Готова'),
    'r05': dict(TitleExtra='', Status='Готова'),
    'r06': dict(TitleExtra='', Status='Новая'),
    'r07': dict(TitleExtra='', Status='Новая'),
    'r08': dict(TitleExtra='', Status='Готова'),
    'r09': dict(TitleExtra='Halogen', Status='Готова'),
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


def title(r):  # proposed Title formula v2.1 (see sheet "Изменения схемы")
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
    ('r02', 'Photo1', 'В папке Atlas лежат копии фото Civic, своих фото молдинга нет', 'Сфотографировать молдинг и этикетку с номером', 'Блокирует'),
    ('r02', 'YearFrom / YearTo', 'Годы не указаны', 'Взять с этикетки или по OEM 3CM8537189B9; проверить, подходит ли Atlas Cross Sport (строка в Fitments)', 'Блокирует'),
    ('r06', 'Model', '«2.0T TSI» это двигатель, а не модель', 'Указать основную машину (например, VW Tiguan), остальные модели внести в Fitments', 'Блокирует'),
    ('r06', 'YearFrom / Fitments', 'Нет годов и списка совместимых машин', 'Подобрать по OEM 06F133062AG (eBay Fitment Plus подскажет по номеру)', 'Блокирует'),
    ('r06', 'Фото', 'В папке VW 2.0T лежит фото решётки Challenger', 'Перенести фото в папку Challenger', 'Важно'),
    ('r07', 'Price', 'Цена не указана', 'Указать цену', 'Блокирует'),
    ('r07', 'Condition', 'Состояние не указано (поставил Used)', 'Подтвердить', 'Важно'),
    ('r04', 'Condition', 'Состояние не указано (поставил Used)', 'Подтвердить', 'Важно'),
    ('r04', 'YearTo / OEMNumber', 'YC-55-R это маркировка пресс-формы, не номер детали. Возможно подходит и 2016 (не уверен)', 'Найти OEM на этикетке, проверить годы', 'Желательно'),
    ('r05', 'Condition', 'Состояние не указано (поставил Used)', 'Подтвердить', 'Важно'),
    ('r05', 'OEMNumber', 'На корпусе только часть номера 92303-D5', 'Сфотографировать этикетку с полным номером', 'Желательно'),
    ('r08', 'OEMNumber', '92101-DW выглядит неполным номером', 'Проверить этикетку, вписать полный номер', 'Важно'),
    ('r08', 'Фото', 'Указано «Scratched», но царапин на фото не видно', 'Добавить реальное фото царапин (защита от возврата «not as described»)', 'Важно'),
    ('r09', 'OEMNumber / Condition', 'Нет номера и состояния (поставил Used)', 'Сфотографировать этикетку, подтвердить состояние', 'Важно'),
    ('r09', 'Фото', 'В папке Rogue лежит скриншот Amazon (масло виноградной косточки)', 'Удалить из папки', 'Важно'),
    ('r01', 'Condition / Model', 'Неясно: новая или б/у; седан или купе', 'Уточнить; при необходимости вписать в TitleExtra (Sedan)', 'Желательно'),
    ('r01, r03', 'Title', 'Это aftermarket (Tong Yang, Gordon). Слово «OEM» в заголовке было бы ошибкой', 'Новая формула Title ставит OEM только при заполненном OEMNumber', 'Учтено'),
    ('r03', 'Price', 'Цена 150 OBO', 'На eBay включить Best Offer; в заголовок OBO не писать', 'Учтено'),
    ('Все', 'Photo1..10', 'Студийные фото выглядят обработанными ИИ (разный фон и подставка с логотипом)', 'Оставить красивое фото первым, но добавить 1-2 реальных фото этикетки и дефектов без обработки', 'Важно'),
    ('Все', 'Photo1..10', 'Пути к фото не импортируются (у AppSheet своя папка для картинок)', 'Прикрепить фото через форму приложения: открыть деталь → Edit → Photo1…', 'Шаг импорта'),
]

SCHEMA = [
    ('Manufacturer', 'Text', 'нет', 'Производитель детали (Mopar, Continental, Tong Yang). Нужен для aftermarket и для eBay поля Brand'),
    ('PartslinkNumber', 'Text', 'нет', 'Номер Partslink у aftermarket деталей (HO1240181). По нему ищут покупатели и кузовные мастерские'),
    ('TitleExtra', 'Text', 'нет', 'Важные слова для заголовка: Halogen, LED, Sedan, Black. Halogen и LED фары это разные детали'),
    ('DiagramURL', 'Image', 'нет', 'Схема «где стоит деталь» (у вас уже есть для 5 деталей). Сайт показывает её в карточке'),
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
    'Как перенести в таблицу «Mila Auto Parts v2»',
    '',
    '1. Сделайте копию таблицы v2 (File → Make a copy) на случай отката.',
    '2. Если согласны с новыми колонками: в листе Parts добавьте справа 4 колонки с точными именами Manufacturer, PartslinkNumber, TitleExtra, DiagramURL.',
    '   В AppSheet: Data → Parts → Regenerate structure. Обычно настройки старых колонок сохраняются, но точно не уверен, поэтому сначала копия приложения (Manage → Copy app).',
    '   Затем замените App formula у Title на формулу из листа «Изменения схемы».',
    '3. Лист «Parts (вставить)»: выделите строки 2-10, колонки A:AD, Copy → в листе Parts таблицы v2 первая пустая строка, колонка A → Paste special → Values only.',
    '   Если добавили новые колонки, так же вставьте AE:AH.',
    '4. Лист «Fitments (вставить)» → лист Fitments, так же Values only.',
    '4б. Лист «Models (новый лист)»: создайте в таблице v2 лист Models и вставьте его целиком. AppSheet его подключать не обязательно, он нужен сайту.',
    '5. В приложении: Sync. Детали со статусом «Новая» (Atlas, дроссель, Challenger) не попадут на публичный сайт, пока не исправите проблемы.',
    '6. Фото: откройте каждую деталь → Edit → прикрепите Photo1… из папок Parts_Images (Google Drive for desktop виден как обычная папка).',
    '',
    'Что заполнил сам и где не уверен:',
    '- Состояние «Used» поставлено там, где оно не указано (A3, Optima, Rogue, Challenger). Проверьте.',
    '- Годы Q5 взяты с этикетки (09-17), у A3 только 2015.',
    '- PartID в формате UNIQUEID(), SKU по формуле из гайда (марка-дата-4 символа ID).',
    '- Title посчитан по новой формуле. Если колонки не добавите, AppSheet пересчитает Title по старой формуле при редактировании.',
    '- Красные ячейки: пустые обязательные поля.',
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
ws.title = 'Parts (вставить)'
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
ws.cell(row=1, column=lc, value='LEN(Title) - не вставлять').font = Font(bold=True)
for ri in range(2, len(rows) + 2):
    ws.cell(row=ri, column=lc, value=f'=LEN(C{ri})')
ws.cell(row=1, column=lc + 1, value='ID в демо').font = Font(bold=True)
for ri, r in enumerate(rows, 2):
    ws.cell(row=ri, column=lc + 1, value=r['_demo'])

ws2 = wb.create_sheet('Fitments (вставить)')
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

ws3 = wb.create_sheet('Проблемы')
ic = ['Деталь (ID в демо)', 'Поле', 'Проблема', 'Что сделать', 'Приоритет']
header(ws3, ic, [fill_v2] * len(ic))
pfill = {'Блокирует': fill_miss, 'Важно': fill_warn}
for ri, it in enumerate(ISSUES, 2):
    for ci, v in enumerate(it, 1):
        cell = ws3.cell(row=ri, column=ci, value=v)
        cell.alignment = wrap
    if it[4] in pfill:
        ws3.cell(row=ri, column=5).fill = pfill[it[4]]
for ci, w in enumerate([14, 18, 52, 58, 12], 1):
    ws3.column_dimensions[get_column_letter(ci)].width = w

ws4 = wb.create_sheet('Изменения схемы')
sc = ['Новая колонка (Parts)', 'Type', 'Обязательна', 'Зачем']
header(ws4, sc, [fill_new] * len(sc))
for ri, it in enumerate(SCHEMA, 2):
    for ci, v in enumerate(it, 1):
        ws4.cell(row=ri, column=ci, value=v).alignment = wrap
r0 = len(SCHEMA) + 3
ws4.cell(row=r0, column=1, value='Title: новая App formula').font = Font(bold=True)
ws4.cell(row=r0 + 1, column=1, value=FORMULA).alignment = wrap
ws4.merge_cells(start_row=r0 + 1, start_column=1, end_row=r0 + 1, end_column=4)
ws4.row_dimensions[r0 + 1].height = 190
ws4.cell(row=r0 + 3, column=1, value='Старые строки не ломаются: пустые новые колонки просто не попадают в заголовок.')
for ci, w in enumerate([22, 10, 12, 80], 1):
    ws4.column_dimensions[get_column_letter(ci)].width = w

ws5 = wb.create_sheet('Как импортировать')
for ri, line in enumerate(HOWTO, 1):
    c = ws5.cell(row=ri, column=1, value=line)
    if ri == 1:
        c.font = Font(bold=True, size=13)
ws5.column_dimensions['A'].width = 140
wb.move_sheet('Как импортировать', offset=-4)
wb.active = 0

MODELS = [('Honda','Civic','Sedan','',2012,2015,'Civic этих лет бывает и купе: если деталь купе, добавьте отдельную строку'),
          ('Volkswagen','Atlas','SUV','','','',''),('Volkswagen','Atlas Cross Sport','SUV','','','',''),
          ('Audi','Q5','SUV','','','',''),('Audi','A3','Sedan','','','','У A3 есть и Sportback (Hatchback)'),
          ('Kia','Optima','Sedan','','','',''),('Dodge','Challenger','Coupe','','','',''),
          ('Kia','Sportage','SUV','','','',''),('Nissan','Rogue','SUV','','','','')]
ws6 = wb.create_sheet('Models (новый лист)')
mc = ['Make', 'Model', 'BodyStyle', 'Model3D', 'YearFrom', 'YearTo', 'Notes']
header(ws6, mc, [fill_new] * len(mc))
for ri, r in enumerate(MODELS, 2):
    for ci, v in enumerate(r, 1):
        ws6.cell(row=ri, column=ci, value=(v if v != '' else None))
for ci, w in enumerate([14, 20, 11, 18, 9, 9, 60], 1):
    ws6.column_dimensions[get_column_letter(ci)].width = w
r0 = len(MODELS) + 3
for i, t in enumerate([
    'Новый лист в таблице v2: одна строка на модель машины (не на деталь). Сайт берёт отсюда тип кузова для 3D.',
    'BodyStyle: Sedan, SUV, Truck, Coupe (есть 3D-кузов) или Hatchback, Van, Wagon (пока показываются ближайшим кузовом).',
    'Model3D: путь к своему 3D-файлу модели, если есть (пока только C300). YearFrom/YearTo: если у поколений разный кузов.',
    'Модели без строки здесь тоже покажутся в 3D, но седаном и с подписью «тип кузова не задан».',
    'Дроссельная заслонка (Model = 2.0T TSI) сюда не внесена: сначала исправить Model на машину.']):
    ws6.cell(row=r0 + i, column=1, value=t)

wb.save(OUT)
for r in rows:
    print(len(r['Title']), r['Status'], r['Title'])
print(OUT)
