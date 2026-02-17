# Simple Choice — Системный документ разработки

> Главный рабочий документ проекта. Перечитывать перед началом каждой фазы.

---

## Документация

Подробная документация проекта находится в папке `docs/`:

- **docs/01_ADMIN_PANEL.md** — админка, режимы добавления товаров, единый справочник значений
- **docs/02_USER_SEARCH.md** — пользовательский поиск (текст и фото), система математической верификации
- **docs/03_FRONTEND_DESIGN.md** — дизайн, UI/UX, цвета, шрифты, компоненты

Перед началом каждой фазы разработки — перечитывай соответствующий документ из `docs/`.

---

## 1. Архитектура проекта

### Стек

| Технология | Роль |
|---|---|
| Next.js 15 (App Router) | Фронтенд + API routes |
| Supabase | PostgreSQL (метаданные) + Storage (картинки) |
| Anthropic Claude Haiku 4.5 | Vision + текстовый анализ |
| Tailwind CSS 4 | Стилизация |
| TypeScript | Типизация всего проекта |

### npm-зависимости

```
# core
next
react
react-dom
typescript
@types/react
@types/react-dom

# supabase
@supabase/supabase-js

# anthropic
@anthropic-ai/sdk

# styling
tailwindcss
@tailwindcss/postcss

# утилиты
jszip              # распаковка zip в AI-режиме админки
```

### Файловая структура

```
simplechoice/
├── CLAUDE.md                          # этот документ
├── docs/
│   ├── 01_ADMIN_PANEL.md              # спецификация админки
│   ├── 02_USER_SEARCH.md              # спецификация поиска
│   └── 03_FRONTEND_DESIGN.md          # спецификация дизайна
│
├── src/
│   ├── app/
│   │   ├── layout.tsx                 # корневой layout (Inter, метатеги)
│   │   ├── page.tsx                   # главная — каталог + поиск
│   │   ├── admin/
│   │   │   └── page.tsx               # админка
│   │   └── api/
│   │       ├── admin/
│   │       │   ├── upload-single/
│   │       │   │   └── route.ts       # POST — ручная загрузка
│   │       │   └── analyze/
│   │       │       └── route.ts       # POST — AI-анализ одной картинки
│   │       ├── catalog/
│   │       │   └── route.ts           # GET — каталог с пагинацией
│   │       ├── search/
│   │       │   └── route.ts           # POST — текстовый поиск
│   │       └── search-image/
│   │           └── route.ts           # POST — поиск по фото
│   │
│   ├── lib/
│   │   ├── constants.ts               # единый справочник (S) + EN→RU маппинг
│   │   ├── supabase.ts                # клиент Supabase (server-side)
│   │   ├── claude.ts                  # клиент Anthropic + промпты
│   │   └── validation.ts             # валидация ответов AI и данных
│   │
│   └── components/
│       ├── SearchBar.tsx              # зона поиска (поле + камера)
│       ├── ProductGrid.tsx            # сетка карточек
│       ├── ProductCard.tsx            # одна карточка в сетке
│       ├── ProductModal.tsx           # модальное окно товара
│       ├── Pagination.tsx             # пагинация
│       ├── LoadingBar.tsx             # полоска загрузки (акцентная)
│       ├── admin/
│       │   ├── ManualUpload.tsx       # ручной режим: форма + превью
│       │   ├── BulkUpload.tsx         # AI-режим: drag-drop + прогресс + результаты
│       │   └── ProductEditCard.tsx    # карточка товара с редактированием (AI-режим)
│       └── ui/
│           └── Select.tsx             # выпадающий список из справочника
│
├── public/                            # статика (если понадобится)
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 2. База данных

### Таблица `products`

```sql
CREATE TABLE products (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at  TIMESTAMPTZ DEFAULT now(),

  -- Ссылка на картинку в Storage
  image_url   TEXT NOT NULL,

  -- Название товара (генерируется AI или вводится вручную)
  name        TEXT NOT NULL,

  -- 11 полей справочника
  category    TEXT NOT NULL,
  subtype     TEXT NOT NULL,
  color       TEXT NOT NULL,
  pattern     TEXT NOT NULL,
  material    TEXT NOT NULL,
  season      TEXT[] NOT NULL DEFAULT '{}',   -- множественный выбор
  style       TEXT[] NOT NULL DEFAULT '{}',   -- множественный выбор
  gender      TEXT NOT NULL,
  fit         TEXT NOT NULL,
  occasion    TEXT[] NOT NULL DEFAULT '{}',   -- множественный выбор
  formality   TEXT NOT NULL,

  -- Источник заполнения
  source      TEXT NOT NULL DEFAULT 'manual'  -- 'manual' | 'ai'
);

-- Индексы для поиска
CREATE INDEX idx_products_category ON products (category);
CREATE INDEX idx_products_color ON products (color);
CREATE INDEX idx_products_material ON products (material);
CREATE INDEX idx_products_gender ON products (gender);
CREATE INDEX idx_products_formality ON products (formality);
CREATE INDEX idx_products_season ON products USING GIN (season);
CREATE INDEX idx_products_style ON products USING GIN (style);
CREATE INDEX idx_products_occasion ON products USING GIN (occasion);
```

### Типы полей

| Поле | Тип в PostgreSQL | Тип в TypeScript | Множественный |
|---|---|---|---|
| category | `TEXT` | `Category` | нет |
| subtype | `TEXT` | `Subtype` | нет |
| color | `TEXT` | `Color` | нет |
| pattern | `TEXT` | `Pattern` | нет |
| material | `TEXT` | `Material` | нет |
| season | `TEXT[]` | `Season[]` | **да** |
| style | `TEXT[]` | `Style[]` | **да** |
| gender | `TEXT` | `Gender` | нет |
| fit | `TEXT` | `Fit` | нет |
| occasion | `TEXT[]` | `Occasion[]` | **да** |
| formality | `TEXT` | `Formality` | нет |

### Дополнительные поля

| Поле | Тип | Описание |
|---|---|---|
| id | `UUID` | Первичный ключ, генерируется автоматически |
| created_at | `TIMESTAMPTZ` | Дата добавления |
| image_url | `TEXT` | Публичная ссылка на картинку в Storage |
| name | `TEXT` | Название товара (на русском, для UI) |
| source | `TEXT` | `'manual'` или `'ai'` — как был добавлен |

---

## 3. Supabase Storage

### Бакет

| Параметр | Значение |
|---|---|
| Имя бакета | `product-images` |
| Публичный | **да** (картинки отдаются по прямой ссылке) |
| Допустимые MIME | `image/jpeg`, `image/png`, `image/webp` |
| Макс. размер файла | 5 MB |

### Формат путей

```
product-images/{uuid}.webp
```

Где `{uuid}` — UUID товара (совпадает с `products.id`). Все картинки хранятся в формате WebP (конвертация на клиенте или при загрузке не требуется — принимаем как есть, расширение в пути для порядка).

### Публичный URL

```
https://{project-ref}.supabase.co/storage/v1/object/public/product-images/{uuid}.webp
```

### Политики (RLS)

```sql
-- Чтение — всем (публичный каталог)
CREATE POLICY "Public read" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

-- Запись — только через server-side (service_role key)
-- Политика не нужна — используем service role в API routes
```

---

## 4. API endpoints

### POST `/api/admin/upload-single`

Ручной режим админки. Загрузка одной картинки + метаданные.

**Входные данные:** `multipart/form-data`

| Поле | Тип | Описание |
|---|---|---|
| image | File | Картинка (JPEG/PNG/WebP, до 5MB) |
| name | string | Название товара |
| category | string | Из справочника |
| subtype | string | Из справочника, привязан к category |
| color | string | Из справочника |
| pattern | string | Из справочника |
| material | string | Из справочника |
| season | string[] | Из справочника, множественный |
| style | string[] | Из справочника, множественный |
| gender | string | Из справочника |
| fit | string | Из справочника |
| occasion | string[] | Из справочника, множественный |
| formality | string | Из справочника |

**Выходные данные:** `application/json`

```json
{ "id": "uuid", "image_url": "https://...", "name": "..." }
```

**HTTP коды:**

| Код | Ситуация |
|---|---|
| 201 | Товар создан |
| 400 | Невалидные данные (не из справочника, отсутствует поле) |
| 413 | Файл > 5MB |
| 415 | Неподдерживаемый формат |
| 500 | Ошибка Supabase |

**Логика:**
1. Принять файл и поля формы
2. Валидация: все 11 полей заполнены, значения из справочника (группа A)
3. Сгенерировать UUID
4. Загрузить картинку в Storage → получить public URL
5. Вставить запись в `products`
6. Вернуть 201 с данными товара

---

### POST `/api/admin/analyze`

AI-режим. Отправка одной картинки в Claude Vision для анализа.

**Входные данные:** `multipart/form-data`

| Поле | Тип | Описание |
|---|---|---|
| image | File | Одна картинка |

**Выходные данные:** `application/json`

```json
{
  "name": "Шерстяной пиджак приталенного кроя",
  "category": "suits",
  "subtype": "blazer",
  "color": "navy",
  "pattern": "solid",
  "material": "wool",
  "season": ["autumn", "winter"],
  "style": ["formal", "minimalist"],
  "gender": "male",
  "fit": "tailored",
  "occasion": ["office", "party"],
  "formality": "business"
}
```

**HTTP коды:**

| Код | Ситуация |
|---|---|
| 200 | Анализ успешен |
| 400 | Невалидный файл |
| 422 | AI вернул невалидные данные (не из справочника) |
| 500 | Ошибка Claude API |

**Логика:**
1. Принять картинку, конвертировать в base64
2. Отправить в Claude Haiku 4.5 Vision с промптом для загрузки (см. раздел 5)
3. Получить JSON с 11 полями + name
4. Валидация ответа AI (группа B): все поля заполнены, значения из справочника
5. Если валидация провалилась — вернуть 422 с описанием что не так
6. Вернуть 200 с данными

**Важно:** этот endpoint НЕ сохраняет в базу. Он только анализирует. Сохранение — отдельным вызовом `upload-single` после ревью админом.

---

### GET `/api/catalog`

Получение каталога с пагинацией.

**Query параметры:**

| Параметр | Тип | По умолчанию | Описание |
|---|---|---|---|
| page | number | 1 | Номер страницы |
| per_page | number | 9 | Кол-во на странице (всегда 9) |

**Выходные данные:** `application/json`

```json
{
  "products": [
    {
      "id": "uuid",
      "name": "Шерстяной пиджак",
      "image_url": "https://...",
      "category": "suits",
      "subtype": "blazer",
      "color": "navy",
      "pattern": "solid",
      "material": "wool",
      "season": ["autumn", "winter"],
      "style": ["formal"],
      "gender": "male",
      "fit": "tailored",
      "occasion": ["office"],
      "formality": "business"
    }
  ],
  "total": 47,
  "page": 1,
  "total_pages": 6
}
```

**HTTP коды:**

| Код | Ситуация |
|---|---|
| 200 | Успех |
| 500 | Ошибка Supabase |

**Логика:**
1. Принять page (default 1)
2. `SELECT * FROM products ORDER BY created_at DESC LIMIT 9 OFFSET (page-1)*9`
3. `SELECT count(*) FROM products` для total
4. Вернуть products + метаданные пагинации

---

### POST `/api/search`

Текстовый поиск. Текст → Claude Haiku → параметры → SQL → результаты.

**Входные данные:** `application/json`

```json
{ "query": "серый хлопковый костюм", "page": 1 }
```

**Выходные данные:** `application/json`

```json
{
  "products": [...],
  "total": 2,
  "page": 1,
  "total_pages": 1,
  "parsed_params": {
    "color": "grey",
    "material": "cotton",
    "category": "suits"
  }
}
```

**HTTP коды:**

| Код | Ситуация |
|---|---|
| 200 | Успех (даже если 0 результатов) |
| 400 | Пустой запрос |
| 422 | AI вернул невалидные параметры |
| 500 | Ошибка Claude API или Supabase |

**Логика:**
1. Принять текст запроса
2. Отправить в Claude Haiku с промптом для поиска (см. раздел 5)
3. Получить JSON с заполненными полями (только упомянутые, остальные null)
4. Валидация (группа C): заполненные поля содержат значения из справочника
5. Построить SQL: WHERE с AND по заполненным полям (группа E)
   - Одиночные поля: `field = value`
   - Множественные поля: `field && ARRAY[values]` (пересечение)
6. Выполнить запрос с пагинацией
7. Вернуть результаты + parsed_params (для отладки)

---

### POST `/api/search-image`

Поиск по фото. Фото → Vision → текст → тот же процесс что `/api/search`.

**Входные данные:** `multipart/form-data`

| Поле | Тип | Описание |
|---|---|---|
| image | File | Фотография (JPEG/PNG/WebP, до 5MB) |
| page | number | Номер страницы (опционально, default 1) |

**Выходные данные:** `application/json`

```json
{
  "products": [...],
  "total": 5,
  "page": 1,
  "total_pages": 1,
  "description": "тёмно-синий шерстяной пиджак приталенного кроя...",
  "parsed_params": {
    "color": "navy",
    "material": "wool",
    "category": "suits",
    "subtype": "blazer",
    "fit": "tailored"
  }
}
```

**HTTP коды:**

| Код | Ситуация |
|---|---|
| 200 | Успех |
| 400 | Невалидный файл |
| 422 | AI вернул невалидные данные |
| 500 | Ошибка Claude API или Supabase |

**Логика:**
1. Принять картинку, конвертировать в base64
2. Отправить в Claude Haiku Vision с промптом для описания (см. раздел 5)
3. Получить текстовое описание одежды (группа V: V1)
4. Отправить это описание в тот же процесс что `/api/search` (шаг 2 далее)
5. Валидация (группа C применяется к результату Vision: V2–V3)
6. SQL-запрос (группа E)
7. Вернуть результаты + description + parsed_params

---

## 5. Промпты для Claude

### Промпт 1: Анализ картинки при загрузке (админка)

Используется в `POST /api/admin/analyze`. Claude Haiku 4.5 с Vision.

```
Ты — система классификации мужской одежды. Проанализируй фотографию и заполни ВСЕ поля. Выбирай значения СТРОГО из указанных списков. Никаких других значений.

## Поля и допустимые значения

category (одно значение):
accessories, hats, pants, outerwear, suits, shoes, shirts, sweaters, sportswear, tshirts, shorts

subtype (одно значение, ДОЛЖЕН соответствовать выбранной category):
- accessories: belt, scarf, bag, wallet, watch, sunglasses
- hats: cap, beanie, fedora, bucket-hat
- pants: jeans, chinos, trousers, cargo
- outerwear: coat, parka, bomber, windbreaker, vest
- suits: suit, blazer, tuxedo
- shoes: sneakers, boots, loafers, oxford, sandals
- shirts: dress-shirt, casual-shirt, flannel, linen-shirt
- sweaters: pullover, cardigan, turtleneck, hoodie
- sportswear: tracksuit, leggings, sports-top, sport-jacket
- tshirts: tshirt, polo, tank-top, henley
- shorts: chino-shorts, denim-shorts, sport-shorts, swim-shorts

color (одно значение):
black, white, grey, navy, blue, red, green, brown, beige, olive, burgundy, yellow

pattern (одно значение):
solid, striped, checkered, plaid, print, camo

material (одно значение):
cotton, wool, polyester, leather, denim, silk, linen, nylon

season (массив, минимум одно значение):
spring, summer, autumn, winter

style (массив, минимум одно значение):
casual, formal, streetwear, sporty, minimalist

gender (одно значение):
male, female, unisex

fit (одно значение):
slim, regular, oversized, tailored

occasion (массив, минимум одно значение):
daily, office, party, outdoor, sport

formality (одно значение):
casual, smart-casual, business, formal

## Дополнительно

name — краткое название товара на русском языке (2–4 слова). Пример: «Шерстяной пиджак», «Белая льняная рубашка».

Верни результат в формате JSON. Никакого текста до или после JSON.
```

**JSON Schema (structured output):**

```json
{
  "type": "object",
  "required": ["name", "category", "subtype", "color", "pattern", "material",
               "season", "style", "gender", "fit", "occasion", "formality"],
  "properties": {
    "name": { "type": "string" },
    "category": { "type": "string", "enum": ["accessories", "hats", "pants", "outerwear", "suits", "shoes", "shirts", "sweaters", "sportswear", "tshirts", "shorts"] },
    "subtype": { "type": "string" },
    "color": { "type": "string", "enum": ["black", "white", "grey", "navy", "blue", "red", "green", "brown", "beige", "olive", "burgundy", "yellow"] },
    "pattern": { "type": "string", "enum": ["solid", "striped", "checkered", "plaid", "print", "camo"] },
    "material": { "type": "string", "enum": ["cotton", "wool", "polyester", "leather", "denim", "silk", "linen", "nylon"] },
    "season": { "type": "array", "items": { "type": "string", "enum": ["spring", "summer", "autumn", "winter"] }, "minItems": 1 },
    "style": { "type": "array", "items": { "type": "string", "enum": ["casual", "formal", "streetwear", "sporty", "minimalist"] }, "minItems": 1 },
    "gender": { "type": "string", "enum": ["male", "female", "unisex"] },
    "fit": { "type": "string", "enum": ["slim", "regular", "oversized", "tailored"] },
    "occasion": { "type": "array", "items": { "type": "string", "enum": ["daily", "office", "party", "outdoor", "sport"] }, "minItems": 1 },
    "formality": { "type": "string", "enum": ["casual", "smart-casual", "business", "formal"] }
  },
  "additionalProperties": false
}
```

---

### Промпт 2: Разбор текстового запроса (поиск)

Используется в `POST /api/search`. Claude Haiku 4.5 (без Vision).

```
Ты — система разбора поисковых запросов для каталога мужской одежды. Пользователь описывает одежду текстом. Твоя задача — извлечь параметры СТРОГО из указанных списков.

## Правила

1. Заполняй ТОЛЬКО те поля, которые явно упомянуты или однозначно подразумеваются в запросе.
2. Если поле не упомянуто — НЕ заполняй его (не включай в JSON).
3. Значения — СТРОГО из списков ниже. Никаких других значений.
4. Если пользователь описывает что-то, чего нет в списках — выбери ближайшее значение.

## Поля и допустимые значения

category (одно значение):
accessories, hats, pants, outerwear, suits, shoes, shirts, sweaters, sportswear, tshirts, shorts

subtype (одно значение, ДОЛЖЕН соответствовать category если category тоже указан):
- accessories: belt, scarf, bag, wallet, watch, sunglasses
- hats: cap, beanie, fedora, bucket-hat
- pants: jeans, chinos, trousers, cargo
- outerwear: coat, parka, bomber, windbreaker, vest
- suits: suit, blazer, tuxedo
- shoes: sneakers, boots, loafers, oxford, sandals
- shirts: dress-shirt, casual-shirt, flannel, linen-shirt
- sweaters: pullover, cardigan, turtleneck, hoodie
- sportswear: tracksuit, leggings, sports-top, sport-jacket
- tshirts: tshirt, polo, tank-top, henley
- shorts: chino-shorts, denim-shorts, sport-shorts, swim-shorts

color (одно значение):
black, white, grey, navy, blue, red, green, brown, beige, olive, burgundy, yellow

pattern (одно значение):
solid, striped, checkered, plaid, print, camo

material (одно значение):
cotton, wool, polyester, leather, denim, silk, linen, nylon

season (массив):
spring, summer, autumn, winter

style (массив):
casual, formal, streetwear, sporty, minimalist

gender (одно значение):
male, female, unisex

fit (одно значение):
slim, regular, oversized, tailored

occasion (массив):
daily, office, party, outdoor, sport

formality (одно значение):
casual, smart-casual, business, formal

## Примеры

Запрос: «серый хлопковый костюм»
Ответ: {"color": "grey", "material": "cotton", "category": "suits"}

Запрос: «повседневная обувь на лето»
Ответ: {"category": "shoes", "style": ["casual"], "season": ["summer"]}

Запрос: «тёплый пуловер»
Ответ: {"category": "sweaters", "subtype": "pullover", "season": ["autumn", "winter"]}

Верни результат в формате JSON. Только заполненные поля. Никакого текста до или после JSON.
```

**JSON Schema (structured output):**

```json
{
  "type": "object",
  "properties": {
    "category": { "type": "string", "enum": ["accessories", "hats", "pants", "outerwear", "suits", "shoes", "shirts", "sweaters", "sportswear", "tshirts", "shorts"] },
    "subtype": { "type": "string" },
    "color": { "type": "string", "enum": ["black", "white", "grey", "navy", "blue", "red", "green", "brown", "beige", "olive", "burgundy", "yellow"] },
    "pattern": { "type": "string", "enum": ["solid", "striped", "checkered", "plaid", "print", "camo"] },
    "material": { "type": "string", "enum": ["cotton", "wool", "polyester", "leather", "denim", "silk", "linen", "nylon"] },
    "season": { "type": "array", "items": { "type": "string", "enum": ["spring", "summer", "autumn", "winter"] }, "minItems": 1 },
    "style": { "type": "array", "items": { "type": "string", "enum": ["casual", "formal", "streetwear", "sporty", "minimalist"] }, "minItems": 1 },
    "gender": { "type": "string", "enum": ["male", "female", "unisex"] },
    "fit": { "type": "string", "enum": ["slim", "regular", "oversized", "tailored"] },
    "occasion": { "type": "array", "items": { "type": "string", "enum": ["daily", "office", "party", "outdoor", "sport"] }, "minItems": 1 },
    "formality": { "type": "string", "enum": ["casual", "smart-casual", "business", "formal"] }
  },
  "additionalProperties": false
}
```

---

### Промпт 3: Описание фото при поиске (Vision → текст)

Используется в `POST /api/search-image`, шаг 1. Claude Haiku 4.5 с Vision.

```
Посмотри на фотографию и опиши одежду, которую видишь. Описание должно быть кратким и конкретным: цвет, материал, тип одежды, крой, стиль. Описывай только одежду и аксессуары, игнорируй человека, фон, обстановку.

Если на фото несколько предметов одежды — опиши каждый отдельно через запятую.

Пиши на русском языке, обычным текстом, без JSON. Одно-два предложения.

Пример: «тёмно-синий шерстяной пиджак приталенного кроя, белая хлопковая рубашка, серые шерстяные брюки классического кроя, коричневые кожаные оксфорды»
```

Результат этого промпта (текстовое описание) подаётся на вход Промпту 2 для разбора на параметры.

---

## 6. Верификация

### Определения (из документации)

```
F = {category, subtype, color, pattern, material, season, style,
     gender, fit, occasion, formality}
|F| = 11

V(f) = множество допустимых значений для поля f
M = {season, style, occasion} — поля с множественным выбором
T(c) = допустимые подтипы для категории c
```

---

### Группа A — Целостность базы данных

**Уравнения:**
```
A1: ∀ товар P, ∀f ∈ F : P(f) ≠ ∅
A2: ∀ товар P, ∀f ∈ F, f ∉ M : P(f) ∈ V(f)
A3: ∀ товар P, ∀f ∈ M : P(f) ⊆ V(f), P(f) ≠ ∅
A4: ∀ товар P : P(subtype) ∈ T(P(category))
```

**Реализация:** функция `validateProduct(data)` в `validation.ts`.

Вызывается:
- Перед каждым `INSERT` в таблицу `products` (в `upload-single`)
- Перед массовым сохранением в AI-режиме

```
validateProduct(data):
  A1 → проверить что все 11 полей не пустые / не null
  A2 → для каждого одиночного поля: значение ∈ соответствующий массив из constants.ts
  A3 → для season, style, occasion: массив не пуст, каждый элемент ∈ соответствующий массив
  A4 → data.subtype ∈ SUBTYPES[data.category]
  → возвращает { valid: true } или { valid: false, errors: string[] }
```

**При ошибке:** запись НЕ сохраняется в базу. Ошибки логируются. Возвращается 400.

---

### Группа B — AI при загрузке картинок

**Уравнения:**
```
B1: AI_image(картинка) → значения ∀f ∈ F
B2: ∀f ∉ M : AI_image(f) ∈ V(f)
B3: ∀f ∈ M : AI_image(f) ⊆ V(f), AI_image(f) ≠ ∅
B4: AI_image(subtype) ∈ T(AI_image(category))
```

**Реализация:** та же функция `validateProduct(data)` применяется к ответу Claude.

Вызывается в `POST /api/admin/analyze` после получения JSON от Claude.

```
response = await claude.analyze(image)
parsed = JSON.parse(response)
validation = validateProduct(parsed)
if (!validation.valid) → вернуть 422
```

**Дополнительно:** structured output (JSON schema) в Claude API выступает первой линией защиты — Claude физически не может вернуть значение вне enum. Валидация в коде — вторая линия.

---

### Группа C — AI при текстовом поиске

**Уравнения:**
```
C1: AI_search(текст) → значения для F_q ⊆ F (только упомянутые поля)
C2: ∀f ∈ F_q, f ∉ M : AI_search(f) ∈ V(f)
C3: ∀f ∈ F_q, f ∈ M : AI_search(f) ⊆ V(f), AI_search(f) ≠ ∅
C4: Если {subtype, category} ⊆ F_q : AI_search(subtype) ∈ T(AI_search(category))
```

**Реализация:** функция `validateSearchParams(data)` в `validation.ts`.

```
validateSearchParams(data):
  Для каждого ключа в data (только заполненные):
    C2 → одиночное поле: значение ∈ соответствующий массив
    C3 → множественное поле: массив не пуст, каждый элемент ∈ массив
    C4 → если есть и subtype, и category: subtype ∈ SUBTYPES[category]
  → возвращает { valid: true, params: отвалидированные } или { valid: false, errors }
```

**При ошибке:** невалидные поля отбрасываются (не ломаем поиск пользователю). Логируем предупреждение. Поиск продолжается по оставшимся валидным полям.

---

### Группа V — Vision при поиске по фото

**Уравнения:**
```
V1: AI_vision(фото) → текст описания одежды
V2: AI_search(AI_vision(фото)) → F_q ⊆ F
V3: C2–C4 автоматически применяются к результату
```

**Реализация:** в `POST /api/search-image`:

```
// V1: фото → текст
description = await claude.describeImage(image)   // Промпт 3

// V2 + V3: текст → параметры (тот же процесс что и текстовый поиск)
params = await claude.parseSearchQuery(description) // Промпт 2
validation = validateSearchParams(params)           // Группа C

// Далее: SQL (Группа E)
```

**Ключевое свойство:** Vision не создаёт новых правил. Если текстовый поиск работает корректно — поиск по фото работает автоматически.

---

### Группа D — Синхронизация документов

**Уравнения:**
```
D1: V₁(f) = V₂(f) для ∀f ∈ F
D2: T₁(c) = T₂(c) для ∀c ∈ V(category)
D3: M₁ = M₂ = {season, style, occasion}
D4: F₁ = F₂ = F
```

**Реализация:** единый файл `src/lib/constants.ts`.

- Все массивы значений объявлены один раз
- Все промпты (раздел 5) строятся из этих же массивов (не хардкодятся)
- Все валидаторы (группы A, B, C) импортируют из `constants.ts`
- Админка (выпадающие списки) строятся из `constants.ts`
- SQL-билдер использует ключи из `constants.ts` для проверки имён полей

**Гарантия D1–D4:** справочник существует в одном месте, все остальные части системы ссылаются на него. Рассинхронизация невозможна по конструкции.

---

### Группа E — Корректность SQL-поиска

**Уравнения:**
```
E1: Для f ∉ M : товар P в результате ⟺ P(f) = AI_search(f) ИЛИ f ∉ F_q
E2: Для f ∈ M : товар P в результате ⟺ P(f) ∩ AI_search(f) ≠ ∅ ИЛИ f ∉ F_q
E3: Результат = пересечение всех фильтров (AND)
```

**Реализация:** функция `buildSearchQuery(params)` в `validation.ts` или отдельном `query-builder.ts`.

```
buildSearchQuery(params):
  let query = supabase.from('products').select('*', { count: 'exact' })

  for (const [field, value] of Object.entries(params)):
    if field ∈ MULTI_SELECT_FIELDS:
      // E2: пересечение массивов — хотя бы один общий элемент
      query = query.overlaps(field, value)    // PostgreSQL &&
    else:
      // E1: точное совпадение
      query = query.eq(field, value)

  // E3: все .eq() и .overlaps() объединяются через AND (поведение Supabase по умолчанию)
  return query
```

---

## 7. Фазы разработки

### Фаза 1 — Фундамент

**Цель:** рабочий Next.js-проект, подключённый к Supabase, с таблицей и бакетом.

**Действия:**
1. `npx create-next-app@latest` с TypeScript, Tailwind, App Router
2. Установить зависимости: `@supabase/supabase-js`, `@anthropic-ai/sdk`, `jszip`
3. Настроить переменные окружения (`.env.local`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ANTHROPIC_API_KEY`
4. Создать `src/lib/supabase.ts` — серверный клиент
5. Подтвердить что `src/lib/constants.ts` на месте (уже создан)
6. Выполнить SQL из раздела 2 в Supabase Dashboard (создание таблицы `products`)
7. Создать бакет `product-images` в Supabase Dashboard (публичный)
8. Настроить шрифт Inter через `next/font/google` в `layout.tsx`
9. Настроить Tailwind: 3 цвета (`#FFFFFF`, `#1A1A1A`, `#C4A882`)

**Создаваемые файлы:**
- `src/app/layout.tsx`
- `src/lib/supabase.ts`
- `.env.local` (шаблон)
- `tailwind.config.ts` (цвета)

**Проверка:** `npm run dev` запускается без ошибок, подключение к Supabase работает.

---

### Фаза 2 — Админка (ручной режим)

**Цель:** можно вручную добавить товар: загрузить картинку, заполнить 11 полей, сохранить.

**Действия:**
1. Создать `src/app/admin/page.tsx` — страница админки с двумя табами (ручной / AI)
2. Создать `src/components/admin/ManualUpload.tsx`:
   - Зона загрузки картинки (drag-drop или клик)
   - Превью загруженной картинки
   - 11 выпадающих списков из `constants.ts`
   - Subtype обновляется при смене category
   - Кнопка «Добавить»
3. Создать `src/components/ui/Select.tsx` — переиспользуемый select
4. Создать `src/lib/validation.ts` — `validateProduct()` (группа A)
5. Создать `src/app/api/admin/upload-single/route.ts`
6. Подтвердить запись в Supabase (Storage + PostgreSQL)

**Создаваемые файлы:**
- `src/app/admin/page.tsx`
- `src/components/admin/ManualUpload.tsx`
- `src/components/ui/Select.tsx`
- `src/lib/validation.ts`
- `src/app/api/admin/upload-single/route.ts`

**Проверка:** загрузить картинку, заполнить все поля, нажать «Добавить». Картинка появляется в Storage, запись — в PostgreSQL. Попытка отправить невалидные данные возвращает ошибку.

---

### Фаза 3 — Админка (AI режим)

**Цель:** массовая загрузка: zip/папка → AI анализирует → ревью → сохранение.

**Действия:**
1. Создать `src/lib/claude.ts` — клиент Anthropic, функция `analyzeImage(base64)`
2. Создать `src/app/api/admin/analyze/route.ts`
3. Создать `src/components/admin/BulkUpload.tsx`:
   - Экран 1: drag-drop зона, «Найдено N изображений», кнопка «Начать анализ»
   - Экран 2: прогресс-бар, «Обработано 47 из 110», последовательная обработка
   - Экран 3: сетка карточек по категориям, клик → правка, крестик → удалить
4. Создать `src/components/admin/ProductEditCard.tsx` — карточка с inline-редактированием
5. Кнопка «Сохранить всё» → пакетный вызов `upload-single` для каждого товара
6. Валидация ответов AI (группа B) через `validateProduct()`

**Зависимости:** `jszip` (для распаковки zip)

**Создаваемые файлы:**
- `src/lib/claude.ts`
- `src/app/api/admin/analyze/route.ts`
- `src/components/admin/BulkUpload.tsx`
- `src/components/admin/ProductEditCard.tsx`

**Проверка:** загрузить zip с 5 картинками одежды. AI заполняет все поля. Значения строго из справочника. Можно отредактировать, удалить. «Сохранить всё» записывает в базу.

---

### Фаза 4 — Пользовательский каталог

**Цель:** главная страница с дизайном из `docs/03_FRONTEND_DESIGN.md`, каталог с пагинацией.

**Действия:**
1. Создать `src/app/page.tsx` — главная страница (три зоны)
2. Создать `src/components/SearchBar.tsx` — зона 1 (заголовок, поле, камера)
3. Создать `src/components/ProductGrid.tsx` — зона 2 (сетка карточек)
4. Создать `src/components/ProductCard.tsx` — одна карточка (фото 3:4 + название)
5. Создать `src/components/ProductModal.tsx` — модальное окно (фото слева, атрибуты справа)
6. Создать `src/components/Pagination.tsx` — зона 3 (цифры)
7. Создать `src/app/api/catalog/route.ts`
8. Дизайн строго по `docs/03_FRONTEND_DESIGN.md`: Inter, 3 цвета, отступы, hover scale 1.02

**Создаваемые файлы:**
- `src/app/page.tsx`
- `src/components/SearchBar.tsx`
- `src/components/ProductGrid.tsx`
- `src/components/ProductCard.tsx`
- `src/components/ProductModal.tsx`
- `src/components/Pagination.tsx`
- `src/app/api/catalog/route.ts`

**Проверка:** открыть главную, видеть сетку 3×3 из товаров (добавленных в фазе 2–3). Пагинация работает. Клик по карточке открывает модалку с атрибутами на русском. Адаптивность: 3/2/1 колонка. Визуально соответствует `docs/03_FRONTEND_DESIGN.md`.

---

### Фаза 5 — Текстовый поиск

**Цель:** ввёл текст → AI разобрал → SQL нашёл → результаты в сетке.

**Действия:**
1. Добавить в `src/lib/claude.ts` функцию `parseSearchQuery(text)`
2. Добавить в `src/lib/validation.ts` функцию `validateSearchParams()`
3. Добавить в `src/lib/validation.ts` (или отдельный файл) функцию `buildSearchQuery()`
4. Создать `src/app/api/search/route.ts`
5. Создать `src/components/LoadingBar.tsx` — полоска загрузки (акцентная, 2px)
6. Обновить `SearchBar.tsx`: обработка ввода, вызов API, отображение результатов
7. Обновить `page.tsx`: состояние поиска, переключение каталог/результаты

**Создаваемые файлы:**
- `src/app/api/search/route.ts`
- `src/components/LoadingBar.tsx`

**Модифицируемые файлы:**
- `src/lib/claude.ts` (добавить parseSearchQuery)
- `src/lib/validation.ts` (добавить validateSearchParams, buildSearchQuery)
- `src/components/SearchBar.tsx`
- `src/app/page.tsx`

**Проверка:** ввести «серый хлопковый костюм». Появляется полоска загрузки. Через 300–500 мс показываются результаты. Строка «Найдено N результатов». Если ничего нет — «Ничего не найдено». Пагинация скрывается если < 9 результатов.

---

### Фаза 6 — Поиск по фото

**Цель:** загрузил фото → Vision описал → те же шаги что текстовый → результаты.

**Действия:**
1. Добавить в `src/lib/claude.ts` функцию `describeImage(base64)`
2. Создать `src/app/api/search-image/route.ts`
3. Обновить `SearchBar.tsx`:
   - Клик по камере → file picker (JPEG, PNG, WebP, до 5MB)
   - После выбора: иконка заменяется на круглый превью 32×32
   - Полоска загрузки
   - Клик по превью → сброс
4. Обновить `page.tsx`: обработка поиска по фото

**Создаваемые файлы:**
- `src/app/api/search-image/route.ts`

**Модифицируемые файлы:**
- `src/lib/claude.ts` (добавить describeImage)
- `src/components/SearchBar.tsx`
- `src/app/page.tsx`

**Проверка:** загрузить фото человека в костюме. Появляется превью + полоска загрузки. Через 500–800 мс показываются подходящие товары. Клик по превью сбрасывает фильтр — каталог возвращается к полному виду.

---

## 8. Правила работы

### Справочник
- **Единый источник:** `src/lib/constants.ts`. Никаких хардкод-значений нигде.
- Промпты для Claude строятся из массивов `constants.ts`, не дублируются вручную.
- Выпадающие списки в админке строятся из `constants.ts`.
- SQL-билдер проверяет имена полей по `constants.ts`.

### Валидация
- Каждый ответ AI валидируется функцией из `validation.ts` перед использованием.
- При ошибке валидации в админке: запись НЕ сохраняется в базу, ошибки логируются, пользователю показывается сообщение.
- При ошибке валидации в поиске: невалидные поля отбрасываются, поиск продолжается по валидным. Предупреждение логируется.

### Обработка картинок
- Строго последовательно: одна картинка за раз (в AI-режиме массовой загрузки).
- Не параллелить вызовы Claude API.

### UI / Дизайн
- Все строки на русском языке (используем `labelRu()` и `FIELD_NAMES_RU`).
- 3 цвета: `#FFFFFF`, `#1A1A1A`, `#C4A882`. Больше никаких.
- 1 шрифт: Inter (Light 300, Regular 400). Letter-spacing 0.05em в заголовках.
- Без теней, скруглений, градиентов, баннеров, хедера, футера.
- Карточки: фото 3:4 + название. Без цены, кнопок, бейджей.
- Hover: `scale(1.02)`, `transition 0.3s`. Единственная анимация кроме полоски загрузки.
- Адаптивность: 3 колонки (>1024px), 2 колонки (768–1024), 1 колонка (<768).

### Код
- TypeScript strict mode.
- Все типы выводятся из `constants.ts` (`as const` + indexed access).
- Серверные вызовы Supabase через `service_role` key (не anon).
- Клиентские вызовы каталога через `anon` key (RLS разрешает чтение).
- Переменные окружения: `NEXT_PUBLIC_*` для клиента, остальные только на сервере.
- Ошибки Claude API: retry 1 раз, затем возвращать ошибку пользователю.
