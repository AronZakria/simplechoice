import { NextRequest, NextResponse } from 'next/server';
import { searchByImage } from '@/lib/claude';
import { validateSearchParams, relaxParams } from '@/lib/validation';
import { supabaseAdmin } from '@/lib/supabase';
import { MULTI_SELECT_FIELDS } from '@/lib/constants';
import type { Product } from '@/lib/validation';

const ACCEPTED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024;
const PER_PAGE = 9;

async function countResults(params: Partial<Product>): Promise<number> {
  let q = supabaseAdmin.from('products').select('id', { count: 'exact', head: true });
  for (const [field, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    if ((MULTI_SELECT_FIELDS as readonly string[]).includes(field)) {
      q = q.overlaps(field, value as string[]);
    } else {
      q = q.eq(field, value as string);
    }
  }
  const { count } = await q;
  return count ?? 0;
}

export async function POST(req: NextRequest) {
  try {
    const fd = await req.formData();
    const image = fd.get('image') as File | null;
    const rawPage = fd.get('page') as string | null;
    const page = Math.max(1, parseInt(rawPage || '1', 10));

    if (!image) {
      return NextResponse.json({ error: 'Изображение обязательно' }, { status: 400 });
    }

    if (!ACCEPTED_MIME.includes(image.type)) {
      return NextResponse.json({ error: 'Формат: JPEG, PNG или WebP' }, { status: 415 });
    }

    if (image.size > MAX_SIZE) {
      return NextResponse.json({ error: 'Максимальный размер — 5 МБ' }, { status: 413 });
    }

    const buffer = Buffer.from(await image.arrayBuffer());
    const base64 = buffer.toString('base64');
    const mediaType = image.type as 'image/jpeg' | 'image/png' | 'image/webp';

    const parsed = await searchByImage(base64, mediaType);
    console.log('Image search raw:', JSON.stringify(parsed));
    delete parsed.gender;

    const { params: strictParams, warnings } = validateSearchParams(parsed);
    console.log('Image search validated:', JSON.stringify(strictParams));
    if (warnings.length > 0) console.warn('Warnings:', warnings);

    if (Object.keys(strictParams).length === 0) {
      return NextResponse.json({ products: [], total: 0, page: 1, total_pages: 0, parsed_params: {} });
    }

    // Прогрессивная релаксация: ослабляем пока не найдём результаты
    let params = strictParams;
    let total = await countResults(params);

    while (total === 0 && Object.keys(params).length > 1) {
      params = relaxParams(params);
      total = await countResults(params);
      console.log(`Relaxed to ${Object.keys(params).length} params → ${total} results:`, JSON.stringify(params));
    }

    // Финальный запрос с пагинацией
    const offset = (page - 1) * PER_PAGE;
    let dbQuery = supabaseAdmin.from('products').select('*', { count: 'exact' });

    for (const [field, value] of Object.entries(params)) {
      if (value === undefined || value === null) continue;
      if ((MULTI_SELECT_FIELDS as readonly string[]).includes(field)) {
        dbQuery = dbQuery.overlaps(field, value as string[]);
      } else {
        dbQuery = dbQuery.eq(field, value as string);
      }
    }

    dbQuery = dbQuery.order('created_at', { ascending: false }).range(offset, offset + PER_PAGE - 1);
    const { data: products, error, count } = await dbQuery;

    if (error) {
      console.error('Image search DB error:', error);
      return NextResponse.json({ error: 'Ошибка поиска' }, { status: 500 });
    }

    const finalTotal = count ?? 0;
    console.log(`Image search: ${finalTotal} results, params:`, JSON.stringify(params));

    return NextResponse.json({
      products: products ?? [],
      total: finalTotal,
      page,
      total_pages: Math.ceil(finalTotal / PER_PAGE),
      parsed_params: params,
    });
  } catch (err) {
    console.error('Image search error:', err);
    return NextResponse.json({ error: 'Ошибка поиска по фото' }, { status: 500 });
  }
}
