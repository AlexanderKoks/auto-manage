# Mila Auto Service — platform (pilot)

Сайт автосервиса и запчастей + админка в одном проекте: **Next.js 16 + Payload CMS 3 + Postgres + S3 (Cloudflare R2)**.
План проекта: https://claude.ai/artifact/TaLjXQejSRMUSgFopV8jTz (раздел «Архитектура под переезд»).

Весь контент сайта и данные на английском; ES/RU — переводы (Payload localization, fallback на EN).

## Что внутри

| Путь | Что |
|---|---|
| `src/collections/` | Services, Parts (+fitments), Vehicles, Bookings, Leads, Media, Users (персонал) |
| `src/globals/Settings.ts` | телефон, адрес, часы, слоты записи (сейчас заглушки) |
| `src/access/roles.ts` | роли: owner, admin, parts-editor, service-advisor, content-editor |
| `src/lib/env.ts` | **вся конфигурация**: проверка переменных окружения при старте |
| `src/lib/data/*` | единственный слой доступа к данным для страниц |
| `src/lib/email.ts`, `sms.ts`, `security.ts` | провайдеры писем/SMS и защита форм за одним интерфейсом |
| `src/app/(frontend)/[locale]/` | сайт: главная, услуги, запчасти (поиск/фильтры), карточка детали + вопрос, запись |
| `src/proxy.ts` | языки: EN без префикса, `/es`, `/ru`; `/en/...` → 301 |
| `src/migrations/` | миграции схемы БД (единственный способ менять схему в проде) |
| `src/seed/` | тестовые данные пилота: админ, услуги EN/ES/RU, 9 реальных деталей с фото из `demo/catalog` |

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

## Проверки

```bash
npm run typecheck && npm run lint
npm run test:int              # права доступа: публично видны только Ready/Listed, без внутренних полей
npm run test:e2e              # языки, редирект /en, форма записи (нужен запущенный сайт)
```

CI: `.github/workflows/platform-ci.yml` (typecheck, lint, migrate, int-тесты, build).

## Деплой пилота (бесплатные тарифы)

1. **Supabase** (Free) → новый проект → Connection string (Transaction pooler) → `DATABASE_URL`.
2. **Cloudflare R2** → bucket `mila-media` → API token (Object Read & Write) → `S3_*`.
   На Vercel нет постоянного диска, поэтому без R2 загрузка фото работать не будет.
3. **Vercel** (Hobby) → Import repo → Root Directory `platform` → Framework Next.js →
   Build Command `npm run build:deploy` (миграции + сборка) → Environment Variables из `.env.example`
   (`SITE_URL=https://<project>.vercel.app`, `SITE_STAGE=pilot`).
4. Один раз локально с прод-переменными: `npm run seed` (фото уйдут в R2).

В пилоте: `noindex`, красная плашка «Pilot», письма и SMS пишутся в лог (нет своего домена и 10DLC).
Vercel Hobby разрешён только для некоммерческого использования: показывать Karen можно, принимать клиентов нельзя.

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
- Телефон, часы, цены услуг — заглушки (см. описания полей в Settings и `src/seed/services.ts`).
- Rate limit в памяти процесса (на serverless слабый); основная защита — Turnstile, включается ключами.
- Аккаунты клиентов (Google/Apple) — фаза 2, отдельная таблица, не через Payload Users.
- Продажа запчастей: сейчас кнопка «Buy on eBay» + заявка; корзина/оплата — по решению.
