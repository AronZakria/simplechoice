# Simple Choice

AI-каталог мужской одежды. Next.js 15 + Supabase + Claude Haiku 4.5.

## Команды

- `npm run dev` — запуск
- `npm run build` — сборка

## Документация

Подробная документация в `docs/`:

- **docs/01_ADMIN_PANEL.md** — админка, режимы добавления товаров
- **docs/02_USER_SEARCH.md** — поиск (текст + фото), математическая верификация
- **docs/03_FRONTEND_DESIGN.md** — дизайн, UI/UX, цвета, шрифты
- **docs/SYSTEM.md** — детальный план разработки: БД, API, промпты, фазы
- **docs/credentials.md** — серверы для деплоя (IP, доступы, характеристики)

Перед началом каждой фазы — читай `docs/SYSTEM.md`.
Перед работой с дизайном — читай `docs/03_FRONTEND_DESIGN.md`.
Перед деплоем — читай `docs/credentials.md` (Production = Node.js, Database = Supabase).

## Структура

- `src/app/` — страницы и API routes
- `src/lib/constants.ts` — ЕДИНЫЙ справочник значений (импортировать ОТОВСЮДУ)
- `src/lib/validation.ts` — валидация (группы A, B, C, E)
- `src/lib/claude.ts` — промпты и вызовы Claude API
- `src/components/` — React-компоненты

## Ключевые правила

- Все значения полей — ТОЛЬКО из `constants.ts`, никакого хардкода
- Каждый ответ AI валидировать перед использованием
- Обработка картинок строго последовательно (одна за раз)
- Дизайн: 3 цвета (`#FFFFFF`, `#1A1A1A`, `#C4A882`), 1 шрифт (Inter), без теней/скруглений/градиентов
- UI на русском, БД на английском, маппинг в `constants.ts`
- TypeScript strict, серверные вызовы через `service_role` key

## Фазы разработки

1. Фундамент (Next.js + Supabase + constants.ts)
2. Админка — ручной режим
3. Админка — AI массовая загрузка
4. Каталог с пагинацией
5. Текстовый поиск
6. Поиск по фото

Детали каждой фазы — в `docs/SYSTEM.md`, раздел 7.
