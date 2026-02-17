import {
  CATEGORIES,
  SUBTYPES,
  COLORS,
  PATTERNS,
  MATERIALS,
  SEASONS,
  STYLES,
  GENDERS,
  FITS,
  OCCASIONS,
  FORMALITIES,
  MULTI_SELECT_FIELDS,
  type Category,
} from './constants';

export interface Product {
  name: string;
  category: string;
  subtype: string;
  color: string;
  pattern: string;
  material: string;
  season: string[];
  style: string[];
  gender: string;
  fit: string;
  occasion: string[];
  formality: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const SINGLE_FIELD_VALUES: Record<string, readonly string[]> = {
  category: CATEGORIES,
  color: COLORS,
  pattern: PATTERNS,
  material: MATERIALS,
  gender: GENDERS,
  fit: FITS,
  formality: FORMALITIES,
};

const MULTI_FIELD_VALUES: Record<string, readonly string[]> = {
  season: SEASONS,
  style: STYLES,
  occasion: OCCASIONS,
};

/** Группа A/B: полная валидация товара перед INSERT */
export function validateProduct(data: unknown): ValidationResult {
  const errors: string[] = [];
  const d = data as Record<string, unknown>;

  // name
  if (!d.name || typeof d.name !== 'string' || d.name.trim() === '') {
    errors.push('name: обязательное поле');
  }

  // A1 + A2: одиночные поля не пустые и ∈ V(f)
  for (const [field, allowed] of Object.entries(SINGLE_FIELD_VALUES)) {
    const val = d[field];
    if (!val || typeof val !== 'string') {
      errors.push(`${field}: обязательное поле`);
    } else if (!(allowed as readonly string[]).includes(val)) {
      errors.push(`${field}: недопустимое значение "${val}"`);
    }
  }

  // A1 + A3: множественные поля — не пустой массив, каждый элемент ∈ V(f)
  for (const [field, allowed] of Object.entries(MULTI_FIELD_VALUES)) {
    const val = d[field];
    if (!Array.isArray(val) || val.length === 0) {
      errors.push(`${field}: обязательное поле (массив, минимум 1)`);
    } else {
      for (const item of val) {
        if (!(allowed as readonly string[]).includes(item)) {
          errors.push(`${field}: недопустимое значение "${item}"`);
        }
      }
    }
  }

  // A4: subtype ∈ SUBTYPES[category]
  const cat = d.category as string;
  const sub = d.subtype as string;
  if (cat && sub && (CATEGORIES as readonly string[]).includes(cat)) {
    const allowedSubs = SUBTYPES[cat as Category];
    if (!(allowedSubs as readonly string[]).includes(sub)) {
      errors.push(`subtype: "${sub}" не подходит для категории "${cat}"`);
    }
  } else if (!sub || typeof sub !== 'string') {
    errors.push('subtype: обязательное поле');
  }

  return { valid: errors.length === 0, errors };
}

/** Группа C: валидация поисковых параметров (только заполненные, невалидные отбрасываются) */
export function validateSearchParams(data: unknown): { params: Partial<Product>; warnings: string[] } {
  const warnings: string[] = [];
  const d = data as Record<string, unknown>;
  const params: Record<string, unknown> = {};

  // одиночные поля
  for (const [field, allowed] of Object.entries(SINGLE_FIELD_VALUES)) {
    const val = d[field];
    if (val !== undefined && val !== null && typeof val === 'string') {
      if ((allowed as readonly string[]).includes(val)) {
        params[field] = val;
      } else {
        warnings.push(`${field}: отброшено невалидное "${val}"`);
      }
    }
  }

  // subtype — проверяем отдельно
  if (typeof d.subtype === 'string' && d.subtype) {
    const cat = params.category as Category | undefined;
    if (cat) {
      const allowedSubs = SUBTYPES[cat];
      if ((allowedSubs as readonly string[]).includes(d.subtype)) {
        params.subtype = d.subtype;
      } else {
        warnings.push(`subtype: "${d.subtype}" не подходит для "${cat}"`);
      }
    } else {
      // без category — проверяем что subtype существует хоть где-то
      const allSubs = Object.values(SUBTYPES).flat();
      if (allSubs.includes(d.subtype)) {
        params.subtype = d.subtype;
      } else {
        warnings.push(`subtype: отброшено невалидное "${d.subtype}"`);
      }
    }
  }

  // множественные поля
  for (const [field, allowed] of Object.entries(MULTI_FIELD_VALUES)) {
    const val = d[field];
    if (Array.isArray(val) && val.length > 0) {
      const valid = val.filter((v) => (allowed as readonly string[]).includes(v));
      if (valid.length > 0) {
        params[field] = valid;
      }
      if (valid.length < val.length) {
        warnings.push(`${field}: часть значений отброшена`);
      }
    }
  }

  return { params: params as Partial<Product>, warnings };
}

/** Приоритет полей для прогрессивной релаксации поиска.
 *  Поля удаляются от наименее важных к наиболее важным. */
const RELAX_ORDER: string[] = [
  'occasion', 'formality', 'fit', 'pattern', 'style', 'material', 'season', 'subtype', 'color', 'category',
];

/** Убирает одно наименее важное поле из параметров */
export function relaxParams(params: Partial<Product>): Partial<Product> {
  const relaxed = { ...params };
  for (const field of RELAX_ORDER) {
    if (field in relaxed) {
      delete (relaxed as Record<string, unknown>)[field];
      return relaxed;
    }
  }
  return relaxed;
}
