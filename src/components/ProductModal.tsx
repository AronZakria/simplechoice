'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { FIELD_NAMES_RU, labelRu, MULTI_SELECT_FIELDS } from '@/lib/constants';

interface ProductModalProps {
  product: Record<string, unknown>;
  onClose: () => void;
}

const DISPLAY_FIELDS = [
  'category', 'subtype', 'color', 'pattern', 'material',
  'season', 'style', 'gender', 'fit', 'occasion', 'formality',
];

export default function ProductModal({ product, onClose }: ProductModalProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const formatValue = (field: string, value: unknown): string => {
    if ((MULTI_SELECT_FIELDS as readonly string[]).includes(field) && Array.isArray(value)) {
      return value.map((v) => labelRu(v, field)).join(', ');
    }
    return labelRu(String(value), field);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
      onClick={onClose}
    >
      <div
        className="bg-white flex flex-col md:flex-row max-w-[900px] w-full max-h-[90vh] mx-4 relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 text-primary text-[24px] leading-none hover:text-accent transition-colors"
        >
          &times;
        </button>

        {/* Photo — 60% */}
        <div className="md:w-[60%] relative aspect-[3/4] md:aspect-auto">
          <Image
            src={product.image_url as string}
            alt={product.name as string}
            fill
            sizes="(max-width: 768px) 100vw, 60vw"
            className="object-cover"
          />
        </div>

        {/* Info — 40% */}
        <div className="md:w-[40%] p-8 overflow-y-auto">
          <h2 className="text-[28px] font-light text-primary mb-6">
            {product.name as string}
          </h2>

          <div className="space-y-3">
            {DISPLAY_FIELDS.map((field) => {
              const value = product[field];
              if (value === undefined || value === null) return null;
              return (
                <div key={field} className="flex justify-between">
                  <span className="text-[14px] text-muted">{FIELD_NAMES_RU[field]}</span>
                  <span className="text-[14px] text-primary text-right max-w-[60%]">
                    {formatValue(field, value)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
