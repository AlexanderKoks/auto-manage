# mila-auto-site — Mila Auto Group (Dallas, TX)

Сайт и админка Mila Auto Group: автосервис и запчасти. Продажа машин живёт на отдельном сайте, https://milaautogroup.com, его код не здесь.

## Что где лежит
| Папка | Что | Состояние |
|---|---|---|
| [platform/](platform/README.md) | сайт и админка (Next.js + Payload) | в работе, https://mila-pilot-taupe.vercel.app |
| [demo/catalog/](demo/catalog/README.md) | первый каталог запчастей, данные из Google Таблицы | архив, старый адрес ведёт на новый сайт |
| [poc/](poc/live-site-setup.md) | AppSheet, скрипты Google Таблицы | архив, не используется |
| [site/](site/RECOMMENDATIONS.md) | HTML-макеты главной | архив |
| [docs/](docs/) | исследования и решения | см. ниже |

Правила работы с кодом: [CLAUDE.md](CLAUDE.md).

## Документы (декабрь 2026)
- [docs/admin-structure.md](docs/admin-structure.md) — структура админки и принятые решения
- [docs/brand/README.md](docs/brand/README.md) — логотип и иконки
- [docs/site-audit.md](docs/site-audit.md) — аудит сайта milaautogroup.com и Google-присутствия, приоритеты
- [docs/ebay-admin-options.md](docs/ebay-admin-options.md) — варианты простой админки для загрузки запчастей на eBay
- [docs/parts-inventory-crm.md](docs/parts-inventory-crm.md) — учет запчастей (мини-CRM): сравнение готовых решений и рекомендация
- [poc/appsheet-setup-guide.md](poc/appsheet-setup-guide.md) — PoC: пошаговая настройка AppSheet + шаблон таблицы poc/mila-parts-template-v2.xlsx

## Ключевые факты
- Адрес: 11310 Plano Rd, Suite C, Dallas, TX 75243
- milaautogroup.com (продажа машин) работает на платформе Dealer Essential, часть правок зависит от неё
