import Anthropic from '@anthropic-ai/sdk';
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
  type Category,
} from './constants';

const MODEL = 'claude-haiku-4-5-20251001';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

// Динамически строим промпты из constants.ts (правило D)

function buildSubtypeList(): string {
  return (CATEGORIES as readonly string[])
    .map((cat) => `- ${cat}: ${(SUBTYPES[cat as Category] as readonly string[]).join(', ')}`)
    .join('\n');
}

/** Промпт 1 — анализ картинки при загрузке (админка) */
export function buildAnalyzePrompt(): string {
  return `Ты — система классификации мужской одежды. Проанализируй фотографию и заполни ВСЕ поля. Выбирай значения СТРОГО из указанных списков. Никаких других значений.

## Поля и допустимые значения

category (одно значение):
${(CATEGORIES as readonly string[]).join(', ')}

subtype (одно значение, ДОЛЖЕН соответствовать выбранной category):
${buildSubtypeList()}

color (одно значение):
${(COLORS as readonly string[]).join(', ')}

pattern (одно значение):
${(PATTERNS as readonly string[]).join(', ')}

material (одно значение):
${(MATERIALS as readonly string[]).join(', ')}

season (массив, минимум одно значение):
${(SEASONS as readonly string[]).join(', ')}

style (массив, минимум одно значение):
${(STYLES as readonly string[]).join(', ')}

gender (одно значение):
${(GENDERS as readonly string[]).join(', ')}

fit (одно значение):
${(FITS as readonly string[]).join(', ')}

occasion (массив, минимум одно значение):
${(OCCASIONS as readonly string[]).join(', ')}

formality (одно значение):
${(FORMALITIES as readonly string[]).join(', ')}

## Дополнительно

name — краткое название товара на русском языке (2–4 слова). Пример: «Шерстяной пиджак», «Белая льняная рубашка».

Верни результат в формате JSON. Никакого текста до или после JSON.`;
}

/** Промпт 2 — разбор текстового запроса (поиск) */
export function buildSearchPrompt(): string {
  return `Ты — система разбора поисковых запросов для каталога мужской одежды. Пользователь описывает одежду текстом. Твоя задача — извлечь параметры СТРОГО из указанных списков.

## Правила

1. Заполняй ТОЛЬКО те поля, которые явно упомянуты или однозначно подразумеваются в запросе.
2. Если поле не упомянуто — НЕ заполняй его (не включай в JSON).
3. Значения — СТРОГО из списков ниже. Никаких других значений.
4. Если пользователь описывает что-то, чего нет в списках — выбери ближайшее значение.

## Поля и допустимые значения

category (одно значение):
${(CATEGORIES as readonly string[]).join(', ')}

subtype (одно значение, ДОЛЖЕН соответствовать category если category тоже указан):
${buildSubtypeList()}

color (одно значение):
${(COLORS as readonly string[]).join(', ')}

pattern (одно значение):
${(PATTERNS as readonly string[]).join(', ')}

material (одно значение):
${(MATERIALS as readonly string[]).join(', ')}

season (массив):
${(SEASONS as readonly string[]).join(', ')}

style (массив):
${(STYLES as readonly string[]).join(', ')}

gender (одно значение):
${(GENDERS as readonly string[]).join(', ')}

fit (одно значение):
${(FITS as readonly string[]).join(', ')}

occasion (массив):
${(OCCASIONS as readonly string[]).join(', ')}

formality (одно значение):
${(FORMALITIES as readonly string[]).join(', ')}

## Примеры

Запрос: «серый хлопковый костюм»
Ответ: {"color": "grey", "material": "cotton", "category": "suits"}

Запрос: «повседневная обувь на лето»
Ответ: {"category": "shoes", "style": ["casual"], "season": ["summer"]}

Верни результат в формате JSON. Только заполненные поля. Никакого текста до или после JSON.`;
}

/** Промпт 3 — описание фото при поиске (Vision → текст) */
const DESCRIBE_PROMPT = `Посмотри на фотографию и опиши одежду, которую видишь. Описание должно быть кратким и конкретным: цвет, материал, тип одежды, крой, стиль. Описывай только одежду и аксессуары, игнорируй человека, фон, обстановку.

Если на фото несколько предметов одежды — опиши каждый отдельно через запятую.

Пиши на русском языке, обычным текстом, без JSON. Одно-два предложения.

Пример: «тёмно-синий шерстяной пиджак приталенного кроя, белая хлопковая рубашка, серые шерстяные брюки классического кроя, коричневые кожаные оксфорды»`;

type MediaType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';

/** Извлекает JSON из ответа Claude (может быть обёрнут в ```json ... ```) */
function extractJSON(text: string): string {
  const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  return match ? match[1].trim() : text.trim();
}

/** Авто-коррекция AI ответа: маппинг близких, но невалидных значений */
function autoCorrect(data: Record<string, unknown>): Record<string, unknown> {
  const result = { ...data };

  // AI путает style и formality — "smart-casual"/"business" это formality, не style
  if (Array.isArray(result.style)) {
    result.style = (result.style as string[]).map((s) => {
      if (s === 'smart-casual') return 'casual';
      if (s === 'business') return 'formal';
      if (s === 'sportswear') return 'sporty';
      return s;
    });
  }

  // Материалы: plastic → synthetic
  if (result.material === 'plastic') result.material = 'synthetic';

  return result;
}

/** Retry wrapper: 1 повтор только при 5xx/сетевых ошибках, не при 4xx */
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err: unknown) {
    const status = (err as { status?: number }).status;
    // Не ретраить клиентские ошибки (4xx)
    if (status && status >= 400 && status < 500) throw err;
    console.warn('Claude API retry after error');
    return await fn();
  }
}

/** Анализ картинки для загрузки (Промпт 1) */
export async function analyzeImage(
  base64: string,
  mediaType: MediaType,
): Promise<Record<string, unknown>> {
  return withRetry(async () => {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 512,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
            { type: 'text', text: buildAnalyzePrompt() },
          ],
        },
      ],
    });

    const text = res.content[0].type === 'text' ? res.content[0].text : '';
    const parsed = JSON.parse(extractJSON(text));
    return autoCorrect(parsed);
  });
}

/** Разбор текстового запроса (Промпт 2) */
export async function parseSearchQuery(
  text: string,
): Promise<Record<string, unknown>> {
  return withRetry(async () => {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 256,
      messages: [
        {
          role: 'user',
          content: `${buildSearchPrompt()}\n\nЗапрос: «${text}»`,
        },
      ],
    });

    const responseText = res.content[0].type === 'text' ? res.content[0].text : '';
    return JSON.parse(extractJSON(responseText));
  });
}

/** Промпт 4 — поиск по фото: Vision → параметры напрямую (один вызов) */
function buildImageSearchPrompt(): string {
  return `Ты — система поиска одежды по фотографии. Посмотри на фото и определи ГЛАВНЫЙ предмет одежды. Извлеки параметры СТРОГО из указанных списков.

## ВАЖНО
- Определи ОДИН главный предмет одежды на фото (самый заметный/центральный)
- НЕ включай gender (каталог только мужской)
- Заполняй только те поля, которые ТОЧНО видны на фото
- Обязательно укажи category и color

## Поля и допустимые значения

category (одно значение):
${(CATEGORIES as readonly string[]).join(', ')}

subtype (одно значение, соответствует category):
${buildSubtypeList()}

color (одно значение):
${(COLORS as readonly string[]).join(', ')}

pattern (одно значение):
${(PATTERNS as readonly string[]).join(', ')}

material (одно значение):
${(MATERIALS as readonly string[]).join(', ')}

style (массив):
${(STYLES as readonly string[]).join(', ')}

fit (одно значение):
${(FITS as readonly string[]).join(', ')}

formality (одно значение):
${(FORMALITIES as readonly string[]).join(', ')}

## Пример

Фото человека в тёмно-синем шерстяном костюме:
{"category": "suits", "subtype": "suit", "color": "navy", "material": "wool", "style": ["formal"], "fit": "tailored", "formality": "formal"}

Верни JSON. Никакого текста до или после.`;
}

/** Поиск по фото — один вызов Vision → параметры */
export async function searchByImage(
  base64: string,
  mediaType: MediaType,
): Promise<Record<string, unknown>> {
  return withRetry(async () => {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 256,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
            { type: 'text', text: buildImageSearchPrompt() },
          ],
        },
      ],
    });

    const text = res.content[0].type === 'text' ? res.content[0].text : '';
    return JSON.parse(extractJSON(text));
  });
}

/** Описание фото при поиске (Промпт 3, legacy) */
export async function describeImage(
  base64: string,
  mediaType: MediaType,
): Promise<string> {
  return withRetry(async () => {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 256,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
            { type: 'text', text: DESCRIBE_PROMPT },
          ],
        },
      ],
    });

    return res.content[0].type === 'text' ? res.content[0].text : '';
  });
}
