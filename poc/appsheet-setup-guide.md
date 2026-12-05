# PoC: настройка AppSheet для учета запчастей (пошагово)

Время: 30–45 минут при первом знакомстве с AppSheet. Цена: $0 (режим прототипа, до 10 тестовых пользователей).

Таблица-шаблон уже создана в вашем Google Drive: **«Mila Auto — учет запчастей (PoC)»**
(https://docs.google.com/spreadsheets/d/1lqdg3QDWOJllaPe0KPCNePLykbxy3DCPldJo-nm35vg/edit). Копия: `poc/mila-parts-template.xlsx`.

> Названия меню AppSheet иногда меняются. Если пункт называется чуть иначе — ищите по смыслу. Места, в которых я не уверен на 100%, помечены «проверить».

---

## 0. Что в таблице

| Лист | Назначение | Ключ |
|---|---|---|
| Vehicles | Машины-доноры | VIN |
| Parts | Детали (главный лист) | PartID |
| Photos | Дополнительные фото детали (сколько угодно) | PhotoID |
| Listings | Объявления и продажи (eBay, FB…) | ListingID |
| Справочник | Списки значений (статусы, состояние, коды деталей) — только для справки | — |

Строки с пометкой «ПРИМЕР» нужны, чтобы AppSheet правильно угадал типы колонок. **Удалите их перед демо** (шаг 9).

## 1. Создать приложение
1. Откройте таблицу → меню **Extensions (Расширения) → AppSheet → Create an app**.
2. AppSheet откроется и создаст приложение из первого листа (Vehicles).
3. Слева **Data → «+» (Add table)** → выберите эту же таблицу → добавьте листы **Parts**, **Photos**, **Listings**. Лист «Справочник» не добавлять.

## 2. Колонки: Vehicles
**Data → Vehicles → Columns** (или значок «Edit columns»):

| Колонка | Type | Настройки |
|---|---|---|
| VIN | Text | Key ✔, Required ✔ |
| Make, Model | Text | |
| Year | Number | |
| PurchaseDate | Date | |
| PurchasePrice | Price | Display name: «Цена покупки» |
| Notes | LongText | |

Добавьте **виртуальные колонки** (кнопка «+ Add virtual column»):

| Имя | Формула (App formula) | Type |
|---|---|---|
| Title | `CONCATENATE([Year], " ", [Make], " ", [Model])` | Text, **Label ✔** |
| PartsCount | `COUNT([Related Parts])` | Number |
| Revenue | `SUM([Related Parts][Revenue])` | Price |
| Profit | `[Revenue] - [PurchasePrice]` | Price |

`[Related Parts]` появится сам после шага 3 (когда Parts.VIN станет ссылкой). Если ругается — сначала сделайте шаг 3, потом вернитесь.

## 3. Колонки: Parts

| Колонка | Type | Настройки |
|---|---|---|
| PartID | Text | Key ✔, Initial value: `UNIQUEID()`, Show ✘ |
| SKU | Text | Label ✔, Editable ✘, Initial value — см. ниже |
| VIN | **Ref** → Vehicles | Required ✔, Display name «Машина-донор» |
| PartName | Text | Required ✔, «Название» |
| PartCode | Enum | Values: ENG, TRN, ALT, STR, HDL, TLL, DOR, BMP, MIR, ECU, ABS, WHL, SUS, INT, OTH. Required ✔ |
| OEMNumber | Text | «OEM номер» |
| Brand | Text | |
| Condition | Enum | Новое, Отличное, Хорошее, Удовлетворительное, На запчасти |
| Location | Text | «Полка» |
| Price | Price | «Цена» |
| Status | Enum | Новая, Сфотографирована, Готова, Выставлена, Продана, Отправлена. Initial value: `"Новая"` |
| MainPhoto | **Image** | «Главное фото», Required ✔ |
| LabelPhoto | **Image** | «Фото бирки» |
| Notes | LongText | |
| AddedBy | Email | Initial value: `USEREMAIL()`, Editable ✘ |
| AddedAt | Date | Initial value: `TODAY()`, Editable ✘ |
| ListedAt, SoldAt | Date | |

**SKU** (Initial value):
```
CONCATENATE(
  RIGHT([VIN], 6), "-", [PartCode], "-",
  RIGHT(CONCATENATE("0", COUNT(SELECT(Parts[PartID],
    AND([VIN] = [_THISROW].[VIN], [PartCode] = [_THISROW].[PartCode]))) + 1), 2)
)
```
Получится `00001A-ALT-01`. Проверить: SKU должен обновиться в форме после выбора машины и кода. Если остается пустым — поставьте Editable ✔, чтобы видеть и при необходимости поправить вручную.

**Виртуальная колонка** Revenue (Price): `SUM([Related Listings][SoldPrice]) - SUM([Related Listings][Fees])`.

## 4. Колонки: Photos и Listings

**Photos**

| Колонка | Type | Настройки |
|---|---|---|
| PhotoID | Text | Key ✔, Initial value `UNIQUEID()`, Show ✘ |
| PartID | Ref → Parts | **Is a part of ✔** (фото создаются прямо внутри карточки детали) |
| Image | Image | Required ✔ |
| SortOrder | Number | |
| AddedAt | DateTime | Initial value `NOW()` |

**Listings**

| Колонка | Type | Настройки |
|---|---|---|
| ListingID | Text | Key ✔, Initial value `UNIQUEID()`, Show ✘ |
| PartID | Ref → Parts | Is a part of ✔ |
| Platform | Enum | eBay, Facebook, Другое. Initial `"eBay"` |
| ItemNumber | Text | «Номер объявления» |
| ListPrice | Price | |
| ListedAt | Date | Initial `TODAY()` |
| SoldPrice, Fees | Price | |
| SoldAt | Date | |

Фото, снятые в приложении, AppSheet сам сохраняет в папку приложения на вашем Google Drive, а в таблицу пишет путь к файлу. Раскладывать руками ничего не нужно.

## 5. Срезы (фильтры)
**Data → Slices → New slice** на таблице Parts:

| Slice | Row filter condition |
|---|---|
| Parts_Ready | `[Status] = "Готова"` |
| Parts_Listed | `[Status] = "Выставлена"` |
| Parts_Sold | `IN([Status], {"Продана", "Отправлена"})` |

## 6. Кнопки-действия (Actions) для Parts
**Actions → New action**, тип «Data: set the values of some columns in this row»:

| Кнопка | Что ставит | Показывать, если (Only if) |
|---|---|---|
| Готова | Status = `"Готова"` | `IN([Status], {"Новая", "Сфотографирована"})` |
| Выставлено | Status = `"Выставлена"`, ListedAt = `TODAY()` | `[Status] = "Готова"` |
| Продано | Status = `"Продана"`, SoldAt = `TODAY()` | `[Status] = "Выставлена"` |

Position: «Prominent», чтобы кнопки были крупными в карточке.

## 7. Экраны (Views)
**UX → Views → New view**:

| Экран | Данные | Тип | Настройки |
|---|---|---|---|
| Запчасти | Parts | Deck | Main image: MainPhoto, Primary: PartName, Secondary: SKU. Sort: AddedAt ↓. Group by: Status |
| Готовы | Parts_Ready | Deck | для Карена: что выставить |
| Выставлены | Parts_Listed | Deck | |
| Проданы | Parts_Sold | Deck | |
| Машины | Vehicles | Deck | Primary: Title, Secondary: Profit |

Форма добавления детали создается автоматически (кнопка «+» на экране «Запчасти»). В **Parts_Form** выставьте порядок полей: Машина-донор → Главное фото → Фото бирки → Название → Код → OEM → Состояние → Полка → Цена.

**Цвет статусов:** UX → Format rules → правило на Parts: если `[Status] = "Готова"` — оранжевый, `"Выставлена"` — синий, `"Продана"` — зеленый.

## 8. Пользователи
1. Справа вверху **Share** → добавьте Google-почты Карена и Сергея. В прототипе — до 10 тестовых пользователей.
2. Они получат письмо со ссылкой. Открыть можно в браузере телефона или в приложении **AppSheet** (App Store / Google Play), войдя под своим Google-аккаунтом.
3. Ярлык на главный экран: в браузере «Поделиться → На экран Домой».

Проверить: если Сергей видит только «Сохранить» и не может удалять — это нормально. Права можно ограничить в **Security → Table → Updates allowed** (например, Сергею запретить Delete).

## 9. Подготовка к демо
1. В таблице удалите все строки «ПРИМЕР» на листах Vehicles, Parts, Listings (заголовки не трогать).
2. Добавьте одну реальную машину-донора.
3. Сергей вносит 10–15 реальных деталей с телефона (тест камеры и скорости).
4. 2–3 детали проведите по статусам до «Продана» с Listing и ценой — тогда на экране «Машины» появится прибыль.

## 10. Что будет после PoC (если понравится)
- Переход в рабочий режим: тариф AppSheet (Starter ~$5 / Core ~$10 за пользователя в месяц) или Google Workspace, где Core обычно включен.
- Интеграция с eBay API (создание объявления из статуса «Готова», автостатус «Продана»).
- AI: распознавание номера детали по фото бирки.
- Структура таблиц менять не придется.
