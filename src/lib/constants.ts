// Simple Choice — Единый справочник значений (S)
// Закрытые списки. Других значений в системе не существует.
// В БД и API — только EN-ключи. RU-переводы — только для UI.

// ── Категории ──────────────────────────────────────────────

export const CATEGORIES = [
  'accessories',
  'hats',
  'pants',
  'outerwear',
  'suits',
  'shoes',
  'shirts',
  'sweaters',
  'sportswear',
  'tshirts',
  'shorts',
] as const;

export type Category = (typeof CATEGORIES)[number];

// ── Подтипы (привязаны к категории) ────────────────────────

export const SUBTYPES: Record<Category, readonly string[]> = {
  accessories: ['belt', 'scarf', 'bag', 'wallet', 'watch', 'sunglasses', 'gloves', 'tie'],
  hats: ['cap', 'beanie', 'fedora', 'bucket-hat'],
  pants: ['jeans', 'chinos', 'trousers', 'cargo'],
  outerwear: ['coat', 'parka', 'bomber', 'windbreaker', 'vest'],
  suits: ['suit', 'blazer', 'tuxedo'],
  shoes: ['sneakers', 'boots', 'loafers', 'oxford', 'sandals'],
  shirts: ['dress-shirt', 'casual-shirt', 'flannel', 'linen-shirt'],
  sweaters: ['pullover', 'cardigan', 'turtleneck', 'hoodie'],
  sportswear: ['tracksuit', 'leggings', 'sports-top', 'sport-jacket'],
  tshirts: ['tshirt', 'polo', 'tank-top', 'henley'],
  shorts: ['chino-shorts', 'denim-shorts', 'sport-shorts', 'swim-shorts'],
} as const;

export type Subtype = (typeof SUBTYPES)[Category][number];

// ── Остальные поля ─────────────────────────────────────────

export const COLORS = [
  'black', 'white', 'grey', 'navy', 'blue', 'red',
  'green', 'brown', 'beige', 'olive', 'burgundy', 'yellow',
] as const;

export const PATTERNS = [
  'solid', 'striped', 'checkered', 'plaid', 'print', 'camo',
] as const;

export const MATERIALS = [
  'cotton', 'wool', 'polyester', 'leather', 'denim', 'silk', 'linen', 'nylon', 'suede', 'synthetic',
] as const;

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;

export const STYLES = ['casual', 'formal', 'streetwear', 'sporty', 'minimalist'] as const;

export const GENDERS = ['male', 'female', 'unisex'] as const;

export const FITS = ['slim', 'regular', 'oversized', 'tailored'] as const;

export const OCCASIONS = ['daily', 'office', 'party', 'outdoor', 'sport'] as const;

export const FORMALITIES = ['casual', 'smart-casual', 'business', 'formal'] as const;

// ── Типы ───────────────────────────────────────────────────

export type Color = (typeof COLORS)[number];
export type Pattern = (typeof PATTERNS)[number];
export type Material = (typeof MATERIALS)[number];
export type Season = (typeof SEASONS)[number];
export type Style = (typeof STYLES)[number];
export type Gender = (typeof GENDERS)[number];
export type Fit = (typeof FITS)[number];
export type Occasion = (typeof OCCASIONS)[number];
export type Formality = (typeof FORMALITIES)[number];

// ── Множественные поля (M) ─────────────────────────────────

export const MULTI_SELECT_FIELDS = ['season', 'style', 'occasion'] as const;

// ── EN → RU маппинг (только для UI) ───────────────────────

export const LABELS_RU: Record<string, string> = {
  // category
  accessories: 'Аксессуары',
  hats: 'Головные уборы',
  pants: 'Брюки и джинсы',
  outerwear: 'Верхняя одежда',
  suits: 'Костюмы и пиджаки',
  shoes: 'Обувь',
  shirts: 'Рубашки и сорочки',
  sweaters: 'Свитера и трикотаж',
  sportswear: 'Спортивная одежда',
  tshirts: 'Футболки и поло',
  shorts: 'Шорты',

  // subtype
  belt: 'Ремень',
  scarf: 'Шарф',
  bag: 'Сумка',
  wallet: 'Кошелёк',
  watch: 'Часы',
  sunglasses: 'Очки',
  gloves: 'Перчатки',
  tie: 'Галстук',
  cap: 'Кепка',
  beanie: 'Шапка',
  fedora: 'Федора',
  'bucket-hat': 'Панама',
  jeans: 'Джинсы',
  chinos: 'Чиносы',
  trousers: 'Брюки',
  cargo: 'Карго',
  coat: 'Пальто',
  parka: 'Парка',
  bomber: 'Бомбер',
  windbreaker: 'Ветровка',
  vest: 'Жилет',
  suit: 'Костюм',
  blazer: 'Пиджак',
  tuxedo: 'Смокинг',
  sneakers: 'Кроссовки',
  boots: 'Ботинки',
  loafers: 'Лоферы',
  oxford: 'Оксфорды',
  sandals: 'Сандалии',
  'dress-shirt': 'Рубашка',
  'casual-shirt': 'Повседневная рубашка',
  flannel: 'Фланелевая рубашка',
  'linen-shirt': 'Льняная рубашка',
  pullover: 'Пуловер',
  cardigan: 'Кардиган',
  turtleneck: 'Водолазка',
  hoodie: 'Худи',
  tracksuit: 'Спортивный костюм',
  leggings: 'Леггинсы',
  'sports-top': 'Спортивная майка',
  'sport-jacket': 'Спортивная куртка',
  tshirt: 'Футболка',
  polo: 'Поло',
  'tank-top': 'Майка',
  henley: 'Хенли',
  'chino-shorts': 'Шорты чинос',
  'denim-shorts': 'Джинсовые шорты',
  'sport-shorts': 'Спортивные шорты',
  'swim-shorts': 'Плавки',

  // color
  black: 'Чёрный',
  white: 'Белый',
  grey: 'Серый',
  navy: 'Синий',
  blue: 'Голубой',
  red: 'Красный',
  green: 'Зелёный',
  brown: 'Коричневый',
  beige: 'Бежевый',
  olive: 'Оливковый',
  burgundy: 'Бордовый',
  yellow: 'Жёлтый',

  // pattern
  solid: 'Однотонный',
  striped: 'Полоска',
  checkered: 'Клетка',
  plaid: 'Шотландка',
  print: 'Принт',
  camo: 'Камуфляж',

  // material
  cotton: 'Хлопок',
  wool: 'Шерсть',
  polyester: 'Полиэстер',
  leather: 'Кожа',
  denim: 'Деним',
  silk: 'Шёлк',
  linen: 'Лён',
  nylon: 'Нейлон',
  suede: 'Замша',
  synthetic: 'Синтетика',

  // season
  spring: 'Весна',
  summer: 'Лето',
  autumn: 'Осень',
  winter: 'Зима',

  // style — "casual" и "formal" уже определены в других полях,
  // но переводы совпадают с контекстом style
  // casual: 'Повседневный' (уже есть, см. formality)
  // formal: 'Формальный' (уже есть, см. formality)
  streetwear: 'Уличный',
  sporty: 'Спортивный',
  minimalist: 'Минималистичный',

  // gender
  male: 'Мужской',
  female: 'Женский',
  unisex: 'Унисекс',

  // fit
  slim: 'Приталенный',
  regular: 'Классический',
  oversized: 'Оверсайз',
  tailored: 'По фигуре',

  // occasion
  daily: 'Каждый день',
  office: 'Офис',
  party: 'Вечеринка',
  outdoor: 'Улица',
  sport: 'Спорт',

  // formality
  // casual: уже определён выше
  'smart-casual': 'Полуделовой',
  business: 'Деловой',
  // formal: уже определён выше
};

// ── Проблема: коллизии ключей ──────────────────────────────
// "casual" встречается в style, formality, occasion (нет — daily)
// "formal" встречается в style и formality
// Единый плоский словарь не может дать разные переводы одному ключу.
//
// Решение: поле-специфичный маппинг для полей с коллизиями.
// UI использует сначала FIELD_LABELS_RU[поле][значение],
// если не нашёл — fallback на LABELS_RU[значение].

export const FIELD_LABELS_RU: Partial<Record<string, Record<string, string>>> = {
  style: {
    casual: 'Повседневный',
    formal: 'Формальный',
    streetwear: 'Уличный',
    sporty: 'Спортивный',
    minimalist: 'Минималистичный',
  },
  formality: {
    casual: 'Повседневный',
    'smart-casual': 'Полуделовой',
    business: 'Деловой',
    formal: 'Вечерний',
  },
};

/** Получить RU-перевод значения. Если есть поле-специфичный — берёт его. */
export function labelRu(value: string, field?: string): string {
  if (field && FIELD_LABELS_RU[field]?.[value]) {
    return FIELD_LABELS_RU[field][value];
  }
  return LABELS_RU[value] ?? value;
}

// ── Названия полей (для модалки / админки) ─────────────────

export const FIELD_NAMES_RU: Record<string, string> = {
  category: 'Категория',
  subtype: 'Тип',
  color: 'Цвет',
  pattern: 'Рисунок',
  material: 'Материал',
  season: 'Сезон',
  style: 'Стиль',
  gender: 'Пол',
  fit: 'Крой',
  occasion: 'Повод',
  formality: 'Формальность',
};
