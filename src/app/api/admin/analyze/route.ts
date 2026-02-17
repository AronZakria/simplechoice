import { NextRequest, NextResponse } from 'next/server';
import { analyzeImage } from '@/lib/claude';
import { validateProduct } from '@/lib/validation';

/** Определяем MIME по magic bytes (надёжнее чем file.type из FormData) */
function detectMime(buffer: Buffer): string | null {
  if (buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF) return 'image/jpeg';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) return 'image/png';
  if (buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
      buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50) return 'image/webp';
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const fd = await req.formData();
    const image = fd.get('image') as File | null;

    if (!image) {
      return NextResponse.json({ error: 'Изображение обязательно' }, { status: 400 });
    }

    const buffer = Buffer.from(await image.arrayBuffer());

    if (buffer.length < 16) {
      return NextResponse.json({ error: 'Файл слишком маленький или пустой' }, { status: 400 });
    }

    if (buffer.length > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'Максимальный размер — 5 МБ' }, { status: 413 });
    }

    // Определяем тип по содержимому, не по заголовку
    const mediaType = detectMime(buffer) as 'image/jpeg' | 'image/png' | 'image/webp' | null;
    if (!mediaType) {
      console.warn('Unknown image format, first bytes:', buffer.slice(0, 16).toString('hex'), 'name:', image.name);
      return NextResponse.json({ error: `Неподдерживаемый формат изображения: ${image.name}` }, { status: 415 });
    }

    const base64 = buffer.toString('base64');

    console.log(`Analyzing: ${image.name} (${mediaType}, ${Math.round(buffer.length / 1024)}KB)`);

    // AI analysis
    const parsed = await analyzeImage(base64, mediaType);

    // Группа B: валидация ответа AI
    const validation = validateProduct(parsed);
    if (!validation.valid) {
      console.warn('AI validation failed:', validation.errors);
      return NextResponse.json(
        { error: 'AI вернул невалидные данные', details: validation.errors },
        { status: 422 },
      );
    }

    return NextResponse.json(parsed, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Analyze error:', message);
    return NextResponse.json({ error: `Ошибка анализа: ${message.slice(0, 200)}` }, { status: 500 });
  }
}
