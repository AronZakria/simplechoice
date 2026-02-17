import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { validateProduct } from '@/lib/validation';
import crypto from 'crypto';

const ACCEPTED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  try {
    const fd = await req.formData();
    const image = fd.get('image') as File | null;

    if (!image) {
      return NextResponse.json({ error: 'Изображение обязательно' }, { status: 400 });
    }

    if (!ACCEPTED_MIME.includes(image.type)) {
      return NextResponse.json({ error: 'Формат: JPEG, PNG или WebP' }, { status: 415 });
    }

    if (image.size > MAX_SIZE) {
      return NextResponse.json({ error: 'Максимальный размер — 5 МБ' }, { status: 413 });
    }

    // Parse multi-select fields from JSON strings
    let season: string[], style: string[], occasion: string[];
    try {
      season = JSON.parse(fd.get('season') as string || '[]');
      style = JSON.parse(fd.get('style') as string || '[]');
      occasion = JSON.parse(fd.get('occasion') as string || '[]');
    } catch {
      return NextResponse.json({ error: 'Невалидный формат массивов' }, { status: 400 });
    }

    const productData = {
      name: fd.get('name') as string,
      category: fd.get('category') as string,
      subtype: fd.get('subtype') as string,
      color: fd.get('color') as string,
      pattern: fd.get('pattern') as string,
      material: fd.get('material') as string,
      season,
      style,
      gender: fd.get('gender') as string,
      fit: fd.get('fit') as string,
      occasion,
      formality: fd.get('formality') as string,
    };

    // Группа A: валидация
    const validation = validateProduct(productData);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.errors.join('; ') }, { status: 400 });
    }

    // Upload image
    const uuid = crypto.randomUUID();
    const buffer = Buffer.from(await image.arrayBuffer());
    const ext = 'webp'; // храним с расширением .webp для порядка

    const { error: storageError } = await supabaseAdmin.storage
      .from('product-images')
      .upload(`${uuid}.${ext}`, buffer, {
        contentType: image.type,
        upsert: false,
      });

    if (storageError) {
      console.error('Storage error:', storageError);
      return NextResponse.json({ error: 'Ошибка загрузки изображения' }, { status: 500 });
    }

    // Get public URL
    const { data: urlData } = supabaseAdmin.storage
      .from('product-images')
      .getPublicUrl(`${uuid}.${ext}`);

    // Insert product
    const { data: product, error: dbError } = await supabaseAdmin
      .from('products')
      .insert({
        ...productData,
        image_url: urlData.publicUrl,
        source: 'manual',
      })
      .select('id, image_url, name')
      .single();

    if (dbError) {
      console.error('DB error:', dbError);
      return NextResponse.json({ error: 'Ошибка сохранения в базу' }, { status: 500 });
    }

    console.log(`Saved: ${product.name} (${productData.category}/${productData.subtype})`);
    return NextResponse.json(product, { status: 201 });
  } catch (err) {
    console.error('Upload error:', err);
    return NextResponse.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
  }
}
