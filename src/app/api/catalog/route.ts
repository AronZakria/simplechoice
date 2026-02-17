import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

const PER_PAGE = 9;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const offset = (page - 1) * PER_PAGE;

    const { data: products, error, count } = await supabaseAdmin
      .from('products')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + PER_PAGE - 1);

    if (error) {
      console.error('Catalog error:', error);
      return NextResponse.json({ error: 'Ошибка загрузки каталога' }, { status: 500 });
    }

    const total = count ?? 0;

    return NextResponse.json({
      products: products ?? [],
      total,
      page,
      total_pages: Math.ceil(total / PER_PAGE),
    });
  } catch (err) {
    console.error('Catalog error:', err);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}
