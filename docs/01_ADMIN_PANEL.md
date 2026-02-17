# Simple Choice — Документ 1: Админка

## Стек

- **Next.js** — фронтенд и серверная часть
- **Supabase PostgreSQL** — база данных (метаданные товаров)
- **Supabase Storage** — хранилище картинок
- **Anthropic Claude API (Vision)** — анализ изображений

---

## Два режима добавления товаров

### Режим 1 — Ручной (по одной картинке)

Загружаешь одну картинку. Справа появляется форма с обязательными полями. Каждое поле — выпадающий список из допустимых значений (см. Справочник). Заполняешь сам. Нажал «Добавить» — картинка в Storage, метаданные в PostgreSQL.

### Режим 2 — AI (массовая загрузка)

Загружаешь zip-файл или выбираешь папку. AI анализирует каждую картинку и заполняет те же самые поля, строго из Справочника. Пометка: «Заполнено AI — рекомендуем проверить».

---

## UX массовой загрузки (три экрана)

**Экран 1 — Загрузка.** Зона drag-and-drop. Кидаешь zip или выбираешь папку. Показывает: «Найдено N изображений». Кнопка «Начать анализ».

**Экран 2 — Ожидание.** Прогресс-бар + «Обработано 47 из 110». Строго последовательно, одна картинка за раз.

**Экран 3 — Результат.** Сетка карточек по категориям. Клик → правка полей. Крестик → удалить. Кнопка «Сохранить всё в каталог».

---

## Хранение

- **Картинки** → Supabase Storage → публичная ссылка
- **Метаданные** → Supabase PostgreSQL → каждый атрибут = колонка

---

## Единый справочник значений (S)

Закрытые списки. Других значений в системе не существует.

### category — 11 значений

| EN | RU |
|---|---|
| `accessories` | Аксессуары |
| `hats` | Головные уборы |
| `pants` | Брюки и джинсы |
| `outerwear` | Верхняя одежда |
| `suits` | Костюмы и пиджаки |
| `shoes` | Обувь |
| `shirts` | Рубашки и сорочки |
| `sweaters` | Свитера и трикотаж |
| `sportswear` | Спортивная одежда |
| `tshirts` | Футболки и поло |
| `shorts` | Шорты |

### subtype — привязан к category

| Категория | Подтипы |
|---|---|
| `accessories` | `belt`, `scarf`, `bag`, `wallet`, `watch`, `sunglasses` |
| `hats` | `cap`, `beanie`, `fedora`, `bucket-hat` |
| `pants` | `jeans`, `chinos`, `trousers`, `cargo` |
| `outerwear` | `coat`, `parka`, `bomber`, `windbreaker`, `vest` |
| `suits` | `suit`, `blazer`, `tuxedo` |
| `shoes` | `sneakers`, `boots`, `loafers`, `oxford`, `sandals` |
| `shirts` | `dress-shirt`, `casual-shirt`, `flannel`, `linen-shirt` |
| `sweaters` | `pullover`, `cardigan`, `turtleneck`, `hoodie` |
| `sportswear` | `tracksuit`, `leggings`, `sports-top`, `sport-jacket` |
| `tshirts` | `tshirt`, `polo`, `tank-top`, `henley` |
| `shorts` | `chino-shorts`, `denim-shorts`, `sport-shorts`, `swim-shorts` |

### color — 12 значений

`black`, `white`, `grey`, `navy`, `blue`, `red`, `green`, `brown`, `beige`, `olive`, `burgundy`, `yellow`

### pattern — 6 значений

`solid`, `striped`, `checkered`, `plaid`, `print`, `camo`

### material — 8 значений

`cotton`, `wool`, `polyester`, `leather`, `denim`, `silk`, `linen`, `nylon`

### season — 4 значения (множественный выбор)

`spring`, `summer`, `autumn`, `winter`

### style — 5 значений (множественный выбор)

`casual`, `formal`, `streetwear`, `sporty`, `minimalist`

### gender — 3 значения

`male`, `female`, `unisex`

### fit — 4 значения

`slim`, `regular`, `oversized`, `tailored`

### occasion — 5 значений (множественный выбор)

`daily`, `office`, `party`, `outdoor`, `sport`

### formality — 4 значения

`casual`, `smart-casual`, `business`, `formal`

---

## Сводка

| Поле | Кол-во | Множественный |
|---|---|---|
| category | 11 | нет |
| subtype | 3–6 на категорию | нет |
| color | 12 | нет |
| pattern | 6 | нет |
| material | 8 | нет |
| season | 4 | да |
| style | 5 | да |
| gender | 3 | нет |
| fit | 4 | нет |
| occasion | 5 | да |
| formality | 4 | нет |

**11 полей. Все обязательные при добавлении.**
