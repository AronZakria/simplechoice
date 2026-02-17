import { NextRequest, NextResponse } from 'next/server';
import { parseSearchQuery } from '@/lib/claude';
import { validateSearchParams, relaxParams } from '@/lib/validation';
import { supabaseAdmin } from '@/lib/supabase';
import { MULTI_SELECT_FIELDS } from '@/lib/constants';
import type { Product } from '@/lib/validation';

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
    const body = await req.json();
    const { query, page: rawPage } = body;

    if (!query || typeof query !== 'string' || !query.trim()) {
      return NextResponse.json({ error: 'Пустой запрос' }, { status: 400 });
    }

    const page = Math.max(1, parseInt(rawPage || '1', 10));

    const parsed = await parseSearchQuery(query.trim());
    console.log('Text search raw:', JSON.stringify(parsed), 'query:', query);
    delete (parsed as Record<string, unknown>).gender;

    const { params: strictParams, warnings } = validateSearchParams(parsed);
    console.log('Text search validated:', JSON.stringify(strictParams));
    if (warnings.length > 0) console.warn('Warnings:', warnings);

    if (Object.keys(strictParams).length === 0) {
      return NextResponse.json({ products: [], total: 0, page: 1, total_pages: 0, parsed_params: {} });
    }

    // Прогрессивная релаксация
    let params = strictParams;
    let total = await countResults(params);

    while (total === 0 && Object.keys(params).length > 1) {
      params = relaxParams(params);
      total = await countResults(params);
      console.log(`Relaxed to ${Object.keys(params).length} params → ${total} results:`, JSON.stringify(params));
    }

    // Финальный запрос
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
      console.error('Search DB error:', error);
      return NextResponse.json({ error: 'Ошибка поиска' }, { status: 500 });
    }

    const finalTotal = count ?? 0;
    console.log(`Text search: ${finalTotal} results, params:`, JSON.stringify(params));

    return NextResponse.json({
      products: products ?? [],
      total: finalTotal,
      page,
      total_pages: Math.ceil(finalTotal / PER_PAGE),
      parsed_params: params,
    });
  } catch (err) {
    console.error('Search error:', err);
    return NextResponse.json({ error: 'Ошибка поиска' }, { status: 500 });
  }
}
