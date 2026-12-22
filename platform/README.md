# Mila Auto Group — platform (pilot)

Сайт автосервиса и запчастей + админка в одном проекте: **Next.js 16 + Payload CMS 3 + Postgres + S3** (в пилоте база и фото в Supabase).
Живой пилот: https://mila-pilot-taupe.vercel.app, админка `/admin`.

Весь контент сайта и данные на английском; ES/RU — переводы (Payload localization, fallback на EN).

## Что внутри

| Путь | Что |
|---|---|
| `src/collections/` | Services, Parts (+fitments), Vehicles (donor cars, staff only), Bookings, Leads, Media, Users (персонал) |
| `src/globals/Settings.ts` | телефон, адрес, часы, правила записи |
| `src/access/roles.ts` | роли: owner, admin, parts-editor, service-advisor, content-editor |
| `src/lib/env.ts` | **вся конфигурация**: проверка переменных окружения при старте |
| `src/lib/data/*` | единственный слой доступа к данным для страниц |
| `src/lib/email.ts`, `sms.ts`, `security.ts` | провайдеры писем/SMS и защита форм за одним интерфейсом |
| `src/app/(frontend)/[locale]/` | сайт: главная, услуги, запчасти (поиск/фильтры), карточка детали + вопрос, запись |
| `src/proxy.ts` | языки: EN без префикса, `/es`, `/ru`; `/en/...` → 301 |
| `src/migrations/` | миграции схемы БД (единственный способ менять схему в проде) |
| `src/seed/`, `seed-data/` | тестовые данные пилота: админ, услуги EN/ES/RU, 9 реальных деталей с фото |

## Локальный запуск

```bash
cd platform
cp .env.example .env          # заполнить DATABASE_URL, PAYLOAD_SECRET, SEED_ADMIN_*
npm ci
npm run migrate               # создать таблицы
npm run seed                  # тестовые данные
npm run dev                   # http://localhost:3000, админка /admin
```

Postgres локально: `docker compose up db` или любой Postgres 16.

**`DATABASE_URL` в `.env` для `dev` и тестов только локальный.** `npm run dev` сам меняет схему базы, если не задано `PAYLOAD_DB_PUSH=false`,
а `test:int` и `test:e2e` создают записи, меняют настройки записи и заводят тестового админа.

## Проверки

```bash
npm run typecheck && npm run lint
npm run test:int              # права доступа: публично видны только Ready/Listed, без внутренних полей
npm run test:e2e              # языки, редирект /en, форма записи (нужен запущенный сайт)
```

CI: `.github/workflows/platform-ci.yml` (typecheck, lint, migrate, int-тесты, build).

## Деплой

Vercel собирает production из `main`: merge в `main` = выкладка на сайт. Каждая сборка запускает `build:deploy`: миграции → seed → сборка.

Preview-сборки остальных веток отключены (Settings → Build and Deployment → Ignored Build Step → *Only build production*):
`DATABASE_URL` и `S3_*` у Preview и Production общие, и миграция из ветки меняла бы живую базу до merge.
Включать обратно только вместе с отдельной базой и хранилищем для Preview.

## Первая настройка (бесплатные тарифы, ~10 минут)

Пилот использует один Supabase и для базы, и для фото (Supabase Storage понимает S3 API),
поэтому нужны только два аккаунта: Supabase и Vercel. На проде фото можно перенести в R2, сменив `S3_*`.

**1. Supabase (Free)** → New project (регион US East). Сохранить пароль базы.
- `DATABASE_URL`: кнопка **Connect** → *Transaction pooler* → URI (порт 6543), подставить пароль.
- Storage → New bucket `media` (private).
- Storage → Settings → S3: включить, **New access key**. Оттуда же endpoint и region.
  - `S3_BUCKET=media`
  - `S3_ENDPOINT=https://<project_ref>.storage.supabase.co/storage/v1/s3`
  - `S3_REGION=<регион проекта, напр. us-east-1>`
  - `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`

**2. Vercel (Hobby)** → Add New → Project → Import `mila-auto-site`.
- Root Directory: `platform`, Framework: Next.js.
- Build Command: `npm run build:deploy` (миграции → seed → сборка; seed повторно ничего не дублирует).
- Environment Variables: всё из шага 1 плюс
  - `PAYLOAD_SECRET` = 32+ случайных символа
  - `SITE_STAGE=pilot`
  - `SITE_URL=https://<project>.vercel.app` (адрес станет известен после первого деплоя; поменять и сделать Redeploy)
  - `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (первый вход в `/admin`, потом сменить пароль)
- Production Branch: `main` (Settings → Environments → Production → Branch Tracking).
- Ignored Build Step: *Only build production* (почему, см. «Деплой»).

**3.** Открыть `https://<project>.vercel.app` и `/admin`.

В пилоте: `noindex`, красная плашка «Pilot», письма и SMS пишутся в лог (нет своего домена и 10DLC).
Supabase Free засыпает после недели без запросов и не делает бэкапов.
Vercel Hobby разрешён только для некоммерческого использования: показывать владельцу можно, принимать клиентов нельзя.

## Импорт партии запчастей (папка + xlsx)

Для партий от Сергея: папка «машина / деталь / фото + Processed» и xlsx с колонками sheet v2 (вкладки Parts и Fitments).

```bash
npm run import:parts -- --dir "<папка партии>"            # пробный прогон, ничего не пишет
npm run import:parts -- --dir "..." --publish SKU1,SKU2 --apply             # запись в базу из .env, эти SKU сразу Ready
```

- Сопоставление по SKU; существующий SKU не перезаписывается (правка в /admin).
- Строки без Make/Model/YearFrom/PartName пропускаются.
- Фото: только перечисленные в Photo1..10, папки `Review/` не берутся, студийные (`Processed/`) первыми, сжатие до 2000 px webp.
- Notes идут во внутренние заметки, на сайт не попадают.
- Импорт на живой сайт: `DATABASE_URL` и `S3_*` из Vercel задать только на время команды, потом вернуть в `.env` локальную базу.
- Проверенный порядок: пробный прогон, показать список, `--only` с новыми SKU, затем `--apply`. Первые детали заведены в базе как `MA-R01`…`MA-R09`, в таблице у них другие SKU: без `--only` они задвоятся.

## Где менять пароли и ключи

Все секреты живут только в двух местах: в Supabase (источник) и в Vercel → Project → Settings →
Environment Variables (копия для сайта). В репозитории, чате и таблицах их нет и быть не должно.
**После любой смены переменной в Vercel нужен Redeploy** (Deployments → ⋯ → Redeploy), иначе сайт работает со старыми значениями.

| Что | Где поменять | Что обновить после |
|---|---|---|
| Пароль базы | Supabase → Project Settings → Database → **Reset database password** | `DATABASE_URL` в Vercel (новый пароль в строке) → Redeploy. Старая строка сразу перестаёт работать. |
| S3 ключи (фото) | Supabase → Storage → S3 → **New access key**, старый ключ удалить (Revoke) | `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` в Vercel → Redeploy |
| `PAYLOAD_SECRET` | Сгенерировать новую строку 32+ символов | Vercel → Redeploy. Все вошедшие в `/admin` будут разлогинены, данные не теряются. |
| Пароль админа | `/admin` → правый верхний угол → свой профиль → **Change password** | Ничего. `SEED_ADMIN_*` на существующего пользователя не влияют. |
| Забыт пароль админа | `/admin/forgot` в пилоте не работает (письма идут в лог). Второй админ меняет пароль в Users, либо удалить пользователя в Supabase → Table editor → `users` и сделать Redeploy с новыми `SEED_ADMIN_*` | — |
| `SEED_ADMIN_EMAIL/PASSWORD` | После первого входа **удалить обе переменные** в Vercel | Seed пропустит создание админа, пароль не висит в настройках |
| Доступ к аккаунтам | Supabase и Vercel → Account → включить 2FA; при передаче компании добавить владельца и удалить себя | — |

Сотрудникам не давать роль `admin`: заводить в `/admin` → Users с ролями `parts-editor`, `service-advisor`, `content-editor`.

## Переезд на платные тарифы (≈1 рабочий день)

1. Supabase → Upgrade to Pro (тот же проект, данные остаются, включаются бэкапы)
   или `pg_dump` → новая база на аккаунте компании → новый `DATABASE_URL`.
2. Vercel → перенести проект в команду компании на Pro.
3. Домен → DNS на Vercel → `SITE_URL=https://<домен>`, `SITE_STAGE=production`.
4. Почта: домен в Resend, SPF/DKIM/DMARC → `EMAIL_PROVIDER=resend`, `NOTIFY_EMAIL`.
5. Turnstile ключи; SMS только после регистрации A2P 10DLC.
6. Удалить тестовые заявки, проверить бэкап и восстановление, прогнать e2e на боевом домене.

Уход с Vercel/Supabase: `output: 'standalone'` + `Dockerfile` запускаются на любом Node-хостинге,
база — обычный Postgres, файлы — любой S3. Код не меняется, только переменные окружения.

## Правила (проверяем в каждом PR)

- Никаких зашитых доменов, ключей и ID: только `src/lib/env.ts`.
- Только стандартные интерфейсы: Postgres через Payload, файлы через S3 API. Без Vercel KV/Blob/Edge Config и Supabase Auth/Realtime.
- Страницы читают данные только через `src/lib/data/*`.
- Схема БД меняется только миграцией: `npm run migrate:create <name>`.
- Секреты только в переменных окружения хостинга, `.env` не коммитим.

## Известные ограничения пилота

- Фото машины в hero — заглушка неизвестного происхождения, заменить своим до публикации.
- Неподтверждённые факты (гарантия, отзывы, доставка и возврат) перечислены в `src/components/admin/Attention.tsx`; цены услуг в `src/seed/services.ts` — заглушки.
- Rate limit в памяти процесса (на serverless слабый); основная защита — Turnstile, включается ключами.
- Аккаунты клиентов (Google/Apple) — фаза 2, отдельная таблица, не через Payload Users.
- Продажа запчастей: сейчас кнопка «Buy on eBay» + заявка; корзина/оплата — по решению.

## Запись на сервис
- Правила: Company settings → Booking (время приёма и число машин на каждый день недели, минимум часов до записи, на сколько дней вперёд).
- Праздники и дни с другим лимитом: Inbox → Closed days & limits. Экран на неделю: Schedule (`/admin/schedule`).
- Звонки и клиентов без записи вносят там же, кнопка New booking: сайт сразу скрывает занятое место.
- Расчёт мест: `src/lib/booking/availability.ts` (чистые функции). Проверка при каждом сохранении: `src/lib/booking/guard.ts`, она блокирует день внутри транзакции, поэтому двое не займут одно место.
- Время хранится в UTC, правила считаются по Далласу (`src/lib/booking/time.ts`).
- Колонки `preferred_date`, `time_slot` (bookings) и `time_slots` (settings) больше не используются. Их можно удалить следующей миграцией после выката.
