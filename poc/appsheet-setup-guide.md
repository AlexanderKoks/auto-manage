# PoC: настройка AppSheet для учета запчастей (v2, упрощенная)

> Архив. С 21 декабря 2026 AppSheet не используется, запчасти и фото ведём в админке сайта.

Обновлено 7 декабря 2026. Цена: $0 (режим прототипа, до 10 тестовых пользователей).

Таблица v2 в Google Drive: **«Mila Auto Parts v2»** · шаблон: `poc/mila-parts-template-v2.xlsx`.
Таблица, папка `Parts_Images` и папка `appsheet` должны лежать рядом: пути к фото в таблице относительные.
Старая таблица (v1) больше не нужна. Приложение лучше создать заново из v2 (Extensions → AppSheet → Create an app), так быстрее, чем переделывать v1.

> Названия меню AppSheet иногда меняются, ищите по смыслу. Неуверенные места помечены «проверить».

## Что изменилось в v2
- Деталь описывается так, как в заголовке eBay: **2023-2025 Kia Sportage Left Driver Side Headlight OEM 92101-DW**. Это и есть набор полей.
- **Обязательных полей 5:** Марка, Модель, Год от, Название детали, Фото 1. Остальное необязательно.
- **Заголовок объявления (Title) собирается сам** из полей.
- **До 10 фото** прямо в форме детали: следующее поле фото появляется, когда заполнено предыдущее.
- **Совместимость** (подходит к другим машинам) — отдельная таблица Fitments: одна деталь → много строк «марка / модель / годы».
- Машина-донор, даты покупки и т.п. — необязательны (лист Vehicles можно вообще не подключать для PoC).

Заголовки обязательных колонок в шаблоне — оранжевые, необязательных — серые.

> Всё содержимое приложения, таблицы и сайта на английском: значения, статусы, названия экранов и кнопок. Русский только в этом гайде.

## Таблицы

| Лист | Зачем | Ключ | В PoC |
|---|---|---|---|
| Parts | Детали, фото, заголовок | PartID | обязательно |
| Fitments | Доп. совместимость | FitmentID | обязательно |
| Listings | Объявления и цена продажи | ListingID | по желанию |
| Vehicles | Машины-доноры (прибыль с машины) | VIN | по желанию |
| Справочник | Списки значений, не подключать | — | — |

## 1. Создать приложение
1. Откройте таблицу v2 → **Extensions → AppSheet → Create an app**.
2. Слева **Data → «+» → Add table → Google Sheets → эта таблица** → добавьте **Fitments** (и при желании Listings, Vehicles). Parts AppSheet подключит сам; если нет — добавьте так же.

## 2. Колонки Parts (главное)

| Колонка | Type | Required | Настройки |
|---|---|---|---|
| PartID | Text | | **Key ✔**, Initial value `UNIQUEID()`, Show ✘ |
| SKU | Text | | Editable ✘, Initial value: `CONCATENATE(UPPER(LEFT([Make],3)), "-", TEXT(TODAY(),"YYMMDD"), "-", RIGHT([PartID],4))` |
| Title | Text | | **Label ✔**, Editable ✘, App formula — см. ниже |
| Make | Text | ✔ | «Марка» |
| Model | Text | ✔ | «Модель» |
| YearFrom | Number | ✔ | «Год от» |
| YearTo | Number | | «Год до» (пусто = один год) |
| PartName | Enum | ✔ | «Деталь». Values — из листа Справочник (Headlight, Tail Light, Side Mirror…). Включить **Allow other values** |
| Position | Enum | | «Сторона/позиция»: Left Driver Side, Right Passenger Side, Front, Rear, Front Left, Front Right, Rear Left, Rear Right, Upper, Lower |
| OEMNumber | Text | | «OEM номер» |
| Condition | Enum | | Used, New, Seller refurbished, For parts or not working. Initial `"Used"` |
| Price | Price | | «Цена» |
| Status | Enum | | Draft, Ready, Listed, Sold, Shipped. Initial `"Draft"` |
| Photo1 | **Image** | ✔ | «Фото 1 (главное)» |
| Photo2 … Photo10 | **Image** | | **Show_If** для PhotoN: `ISNOTBLANK([Photo{N-1}])`, например у Photo2: `ISNOTBLANK([Photo1])` |
| DonorVIN | Text (или Ref → Vehicles, если подключили Vehicles) | | «Машина-донор» |
| Location | Text | | «Полка» |
| Notes | LongText | | |
| AddedBy | Email | | Initial `USEREMAIL()`, Editable ✘, Show ✘ |
| AddedAt | Date | | Initial `TODAY()`, Editable ✘ |
| ListedAt, SoldAt | Date | | Show ✘ в форме (заполняются кнопками) |

**Title** (App formula):
```
CONCATENATE(
  [YearFrom],
  IF(AND(ISNOTBLANK([YearTo]), [YearTo] <> [YearFrom]), CONCATENATE("-", [YearTo]), ""),
  " ", [Make], " ", [Model],
  IF(ISNOTBLANK([Position]), CONCATENATE(" ", [Position]), ""),
  " ", [PartName],
  IF(ISNOTBLANK([OEMNumber]), CONCATENATE(" OEM ", [OEMNumber]), "")
)
```
Результат: `2023-2025 Kia Sportage Left Driver Side Headlight OEM 92101-DW`.

**Лимит eBay — 80 символов в заголовке.** Добавьте виртуальную колонку `TitleLength` = `LEN([Title])` и Format rule: если `LEN([Title]) > 80` — красный. Проверить: при длинных названиях может понадобиться сокращать Position (например «Left» вместо «Left Driver Side»).

Почему 10 колонок фото, а не отдельная таблица фото: Сергей снимает все фото в одной форме, без перехода в подформы. Для eBay это массив до 10 ссылок — сопоставляется один к одному. Если когда-то понадобится больше 10 — вынесем в отдельную таблицу, данные переносятся скриптом.

## 3. Колонки Fitments (совместимость)

| Колонка | Type | Required | Настройки |
|---|---|---|---|
| FitmentID | Text | | Key ✔, Initial `UNIQUEID()`, Show ✘ |
| PartID | Ref → Parts | ✔ | **Is a part of ✔** |
| Make | Text | ✔ | Initial value: `[PartID].[Make]` |
| Model | Text | ✔ | |
| YearFrom | Number | ✔ | |
| YearTo | Number | | |
| Notes | Text | | двигатель/комплектация, если важно |

Благодаря «Is a part of» в форме детали появится блок **Fitments → New**: Сергей добавляет «BMW / 5 Series / 2017 / 2020» прямо при создании детали.

В Parts AppSheet сам создаст виртуальную колонку `Related Fitments`. Для удобства добавьте виртуальную колонку `FitsAlso`:
```
TEXT(SELECT(Fitments[Model], [PartID] = [_THISROW].[PartID]))
```

**Важно про eBay:** с октября 2025 у eBay работает Fitment Plus — если в объявлении указан бренд и OEM номер, eBay сам подбирает совместимые машины. Поэтому Fitments заполнять **только когда номера нет или Сергей точно знает доп. совместимость**. Не нужно вбивать вручную все модели — это долго и источник ошибок. При интеграции с eBay каждая строка Fitments превратится в строки Compatibility (Year / Make / Model) с раскрытием диапазона лет.

## 4. Listings и Vehicles (по желанию)
- **Listings:** ListingID (Key, `UNIQUEID()`), PartID (Ref → Parts, Is a part of ✔), Platform (Enum: eBay, Facebook, Other; Initial `"eBay"`), ItemNumber, ListPrice, ListedAt (`TODAY()`), SoldPrice, Fees, SoldAt.
- **Vehicles:** VIN (Key), Make, Model, Year, PurchasePrice — все необязательные кроме VIN. Если подключили, сделайте Parts.DonorVIN типом Ref → Vehicles.

## 5. Фильтры (Slices) на Parts
| Slice | Условие |
|---|---|
| Parts_Ready | `[Status] = "Ready"` |
| Parts_Listed | `[Status] = "Listed"` |
| Parts_Sold | `IN([Status], {"Sold", "Shipped"})` |

## 6. Кнопки (Actions) на Parts
Тип «Data: set the values of some columns in this row», Position: Prominent.

| Кнопка | Что ставит | Показывать, если |
|---|---|---|
| Ready | Status = `"Ready"` | `[Status] = "Draft"` |
| Listed | Status = `"Listed"`, ListedAt = `TODAY()` | `[Status] = "Ready"` |
| Sold | Status = `"Sold"`, SoldAt = `TODAY()` | `[Status] = "Listed"` |

## 7. Экраны (UX → Views)
| Экран | Данные | Тип | Настройки |
|---|---|---|---|
| Parts | Parts | Deck | Main image: Photo1, Primary: Title, Secondary: Price. Sort: AddedAt ↓. Group by: Status |
| Ready | Parts_Ready | Deck | для Карена |
| Listed | Parts_Listed | Deck | |
| Sold | Parts_Sold | Deck | |

**Порядок полей в форме (Parts_Form → Column order):** Photo1…Photo10 → Make → Model → YearFrom → YearTo → PartName → Position → OEMNumber → Condition → Price → Fitments → Location → Notes.
Фото первыми — Сергей сначала снимает, потом заполняет, глядя на деталь.

## 8. Пользователи
**Share** → почты Карена и Сергея. Они открывают ссылку в браузере телефона или в приложении **AppSheet** (App Store / Google Play) под своим Google-аккаунтом.

## 9. Перед демо
1. Удалите строки «ПРИМЕР» на всех листах (заголовки не трогать).
2. Сергей вносит 10–15 реальных деталей.
3. Проверьте длину заголовков (≤ 80) и что фото открываются.

## После PoC
Интеграция с eBay API: Title → заголовок, Photo1–10 → фото, OEMNumber + Make → Fitment Plus, Fitments → Compatibility, Condition → condition ID. Структура таблиц уже под это.
