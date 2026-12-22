# Живой сайт: AppSheet → Google Sheet → сайт на Vercel

> Архив. С 21 декабря 2026 запчасти и фото живут в базе нового сайта (`platform/`), эта схема не используется.

Обновлено 8 декабря 2026. Цена: $0 (Apps Script бесплатно, Vercel Hobby для демо).

```
Сергей (AppSheet) → Google Sheet "Mila Auto Parts v2" → Apps Script Web App (public-api.gs)
      → Vercel /api/parts, /api/img (кеш CDN) → сайт demo/catalog
```

Что попадает на сайт: только детали со статусом **Ready, Listed, Sold, Shipped** и только публичные колонки.
Никогда: DonorVIN, Location, Notes, AddedBy, ListedAt, SoldAt, строки Draft. Fitments.Notes показывается на сайте, писать туда только то, что можно видеть покупателю.
Фото в Drive остаются приватными, доступ к папкам не меняется.

## 1. Apps Script (5 мин)
Отдельный проект, не тот, где скрипт импорта: Google не даёт веб-приложению «текущую» таблицу, поэтому API открывает её по id.
1. script.google.com → **New project** → назвать `Mila Parts Public API`.
2. Стереть всё в `Code.gs`, вставить весь `poc/public-api.gs` → Save.
3. Сверху выбрать функцию **apiWarmUp** → Run. Google попросит доступ: Review permissions → ваш аккаунт → Advanced → Go to … (unsafe) → Allow.
   Окно попросит доступ к таблицам и к Drive целиком: так Apps Script называет любой доступ. Скрипт только читает таблицу и фото, ничего не меняет и не открывает доступ к файлам.
4. В Execution log должно быть: `Public parts: N of M rows. Photos found: K.` Там же список путей к фото, которых нет в Drive, и деталей, скрытых статусом.
5. **Deploy → New deployment** → шестерёнка → **Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy → скопировать URL, который заканчивается на `/exec`.
   Проверка: открыть URL в браузере, должен быть JSON с `"parts":[...]`.

После правки скрипта: Deploy → Manage deployments → карандаш → Version: **New version** → Deploy. URL не меняется.

## 2. Vercel (5 мин)
1. vercel.com → Sign up with GitHub → Add New → Project → Import репозиторий `mila-auto-site`.
2. Framework Preset: **Other**. Root Directory: **demo/catalog**. Build Command: пусто.
3. Environment Variables: `APPS_SCRIPT_URL` = URL из шага 1.5.
4. Deploy. Внизу страницы сайта должно быть **Live inventory · updated …**. Если там «UI concept · sample data», сайт не достучался до API: открыть `<сайт>/api/parts`, там будет текст ошибки.

Сайт берёт код из ветки main. Обновления сайта приходят через merge в main, Vercel пересобирает сам.

## Как это работает
- Новая деталь или смена статуса в AppSheet видна на сайте примерно через 2 минуты (кеш скрипта 60 с + CDN 60 с).
- Первая загрузка после большого добавления фото может занять до 10–20 секунд: скрипт ищет новые фото в Drive порциями по 40.
- Если фото заменили файлом с тем же именем: в Apps Script запустить `apiResetPhotoCache`, затем `apiWarmUp`.
- Если API недоступен, сайт показывает последний снимок из `data/sheet-snapshot.json`, а не пустую страницу.
- Примеры «Sample listing» включены (`js/config.js` → `includeSamples`). Перед показом сайта покупателям поставить `false`.

## Ограничения и что дальше
- Vercel Hobby предназначен для личных некоммерческих проектов. Для демо подходит; для настоящего сайта магазина нужен Vercel Pro ($20/мес) или бесплатный Cloudflare Pages (переезд — те же файлы, функции переписать на Pages Functions).
- Apps Script: до ~30 одновременных запросов, поэтому CDN-кеш обязателен (он есть). Для 1000+ деталей или частых изменений — Postgres (Supabase), меняется только `api/_script.mjs`.
- Фото без ресайза. Для 100+ деталей добавить ресайз (Vercel Image Optimization или Cloudinary/R2).
