'use client';

import { useState, useRef, type DragEvent } from 'react';
import JSZip from 'jszip';
import { labelRu } from '@/lib/constants';
import type { Product } from '@/lib/validation';
import ProductEditCard from './ProductEditCard';

type ProductWithPreview = Product & { previewUrl: string; file: File };

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024;

type Screen = 'upload' | 'processing' | 'review';

export default function BulkUpload() {
  const [screen, setScreen] = useState<Screen>('upload');
  const [files, setFiles] = useState<File[]>([]);
  const [products, setProducts] = useState<ProductWithPreview[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [processed, setProcessed] = useState(0);
  const [total, setTotal] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const extractImages = async (fileList: FileList) => {
    const images: File[] = [];

    for (const f of Array.from(fileList)) {
      if (ACCEPTED_IMAGE_TYPES.includes(f.type) && f.size <= MAX_SIZE) {
        images.push(f);
      } else if (f.type === 'application/zip' || f.name.endsWith('.zip')) {
        const zip = await JSZip.loadAsync(await f.arrayBuffer());
        for (const [name, entry] of Object.entries(zip.files)) {
          if (entry.dir) continue;
          // Фильтр macOS служебных файлов
          if (name.startsWith('__MACOSX/')) continue;
          const basename = name.split('/').pop() || '';
          if (basename.startsWith('._') || basename.startsWith('.')) continue;
          const ext = basename.split('.').pop()?.toLowerCase();
          if (!ext || !['jpg', 'jpeg', 'png', 'webp'].includes(ext)) continue;
          const data = await entry.async('arraybuffer');
          if (data.byteLength === 0 || data.byteLength > MAX_SIZE) continue;
          const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
          images.push(new File([data], basename, { type: mime }));
        }
      }
    }

    return images;
  };

  const handleFiles = async (fileList: FileList) => {
    const images = await extractImages(fileList);
    setFiles(images);
  };

  const onDrop = async (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    await handleFiles(e.dataTransfer.files);
  };

  const startAnalysis = async () => {
    if (files.length === 0) return;

    setScreen('processing');
    setTotal(files.length);
    setProcessed(0);
    setProducts([]);
    setErrors([]);

    const results: ProductWithPreview[] = [];
    const errs: string[] = [];

    // Строго последовательно (одна за раз)
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const fd = new FormData();
        fd.append('image', file);

        const res = await fetch('/api/admin/analyze', { method: 'POST', body: fd });

        if (res.ok) {
          const data = await res.json();
          results.push({
            ...data,
            previewUrl: URL.createObjectURL(file),
            file,
          });
        } else {
          const errData = await res.json().catch(() => ({ error: 'Ошибка' }));
          errs.push(`${file.name}: ${errData.error || errData.details?.join('; ') || 'Ошибка анализа'}`);
        }
      } catch {
        errs.push(`${file.name}: Ошибка сети`);
      }

      setProcessed(i + 1);
    }

    setProducts(results);
    setErrors(errs);
    setScreen('review');
  };

  const handleUpdate = (index: number, data: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p, i) => (i === index ? { ...p, ...data } : p)),
    );
  };

  const handleDelete = (index: number) => {
    setProducts((prev) => prev.filter((_, i) => i !== index));
  };

  const saveAll = async () => {
    setSaving(true);
    setSaveMessage(null);

    let saved = 0;
    const saveErrors: string[] = [];

    for (const product of products) {
      const fd = new FormData();
      fd.append('image', product.file);
      fd.append('name', product.name);
      fd.append('category', product.category);
      fd.append('subtype', product.subtype);
      fd.append('color', product.color);
      fd.append('pattern', product.pattern);
      fd.append('material', product.material);
      fd.append('season', JSON.stringify(product.season));
      fd.append('style', JSON.stringify(product.style));
      fd.append('gender', product.gender);
      fd.append('fit', product.fit);
      fd.append('occasion', JSON.stringify(product.occasion));
      fd.append('formality', product.formality);

      try {
        const res = await fetch('/api/admin/upload-single', { method: 'POST', body: fd });
        if (res.ok) {
          saved++;
        } else {
          const err = await res.json().catch(() => ({ error: 'Ошибка' }));
          saveErrors.push(`${product.name}: ${err.error}`);
        }
      } catch {
        saveErrors.push(`${product.name}: Ошибка сети`);
      }
    }

    if (saveErrors.length > 0) {
      setErrors((prev) => [...prev, ...saveErrors]);
    }

    setSaveMessage(`Сохранено: ${saved} из ${products.length}`);
    if (saved === products.length) {
      // Reset
      setProducts([]);
      setFiles([]);
      setScreen('upload');
    }

    setSaving(false);
  };

  // Группировка по category
  const grouped = products.reduce<Record<string, { product: ProductWithPreview; originalIndex: number }[]>>(
    (acc, product, index) => {
      const cat = product.category || 'unknown';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push({ product, originalIndex: index });
      return acc;
    },
    {},
  );

  return (
    <div>
      {/* Upload screen */}
      {screen === 'upload' && (
        <div>
          <div
            className={`border border-dashed p-12 flex flex-col items-center justify-center cursor-pointer transition-colors ${
              dragOver ? 'border-accent' : 'border-muted/40'
            }`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
          >
            <p className="text-muted text-[14px]">Перетащите ZIP или изображения</p>
            <p className="text-muted/60 text-[13px] mt-2">JPEG, PNG, WebP до 5 МБ</p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".zip,image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => { if (e.target.files) handleFiles(e.target.files); }}
          />

          {files.length > 0 && (
            <div className="mt-6 flex items-center gap-4">
              <p className="text-[14px] text-primary">Найдено {files.length} изображений</p>
              <button
                onClick={startAnalysis}
                className="border border-primary px-6 py-2 text-[14px] text-primary hover:border-accent hover:text-accent transition-colors"
              >
                Начать анализ
              </button>
            </div>
          )}
        </div>
      )}

      {/* Processing screen */}
      {screen === 'processing' && (
        <div className="py-12">
          <p className="text-[14px] text-primary mb-4">Обработано {processed} из {total}</p>
          <div className="w-full h-[2px] bg-muted/20">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${total > 0 ? (processed / total) * 100 : 0}%` }}
            />
          </div>
        </div>
      )}

      {/* Review screen */}
      {screen === 'review' && (
        <div>
          {Object.entries(grouped).map(([cat, items]) => (
            <div key={cat} className="mb-8">
              <h3 className="text-[16px] text-primary mb-4">{labelRu(cat, 'category')}</h3>
              <div className="space-y-4">
                {items.map(({ product, originalIndex }) => (
                  <ProductEditCard
                    key={originalIndex}
                    product={product}
                    index={originalIndex}
                    onUpdate={handleUpdate}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </div>
          ))}

          {errors.length > 0 && (
            <div className="mt-6">
              <p className="text-[13px] text-red-600 mb-2">Ошибки:</p>
              {errors.map((err, i) => (
                <p key={i} className="text-[12px] text-red-500">{err}</p>
              ))}
            </div>
          )}

          {saveMessage && (
            <p className="mt-4 text-[13px] text-accent">{saveMessage}</p>
          )}

          {products.length > 0 && (
            <button
              onClick={saveAll}
              disabled={saving}
              className="mt-6 border border-primary px-8 py-2 text-[14px] text-primary hover:border-accent hover:text-accent transition-colors disabled:opacity-40"
            >
              {saving ? 'Сохранение...' : `Сохранить всё (${products.length})`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
