'use client';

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
  FIELD_NAMES_RU,
  type Category,
} from '@/lib/constants';
import type { Product } from '@/lib/validation';
import Select from '@/components/ui/Select';
import MultiSelect from '@/components/ui/MultiSelect';

interface ProductEditCardProps {
  product: Product & { previewUrl: string };
  index: number;
  onUpdate: (index: number, data: Partial<Product>) => void;
  onDelete: (index: number) => void;
}

export default function ProductEditCard({ product, index, onUpdate, onDelete }: ProductEditCardProps) {
  const subtypeOptions = product.category ? SUBTYPES[product.category as Category] : [];

  const handleCategoryChange = (val: string) => {
    onUpdate(index, { category: val, subtype: '' });
  };

  return (
    <div className="border border-muted/20 p-4 relative">
      {/* Delete button */}
      <button
        onClick={() => onDelete(index)}
        className="absolute top-3 right-3 text-muted hover:text-primary text-[18px] leading-none"
      >
        &times;
      </button>

      <div className="flex gap-4">
        {/* Thumbnail */}
        <div className="w-20 h-[107px] flex-shrink-0">
          <img
            src={product.previewUrl}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Fields */}
        <div className="flex-1 grid grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Name */}
          <div className="col-span-2 lg:col-span-3">
            <label className="block text-[13px] text-muted mb-1">Название</label>
            <input
              type="text"
              value={product.name}
              onChange={(e) => onUpdate(index, { name: e.target.value })}
              className="w-full bg-transparent border-0 border-b border-primary pb-1 text-[13px] text-primary outline-none focus:border-accent transition-colors"
            />
          </div>

          <Select label={FIELD_NAMES_RU.category} options={CATEGORIES} value={product.category} onChange={handleCategoryChange} field="category" />
          <Select label={FIELD_NAMES_RU.subtype} options={subtypeOptions} value={product.subtype} onChange={(v) => onUpdate(index, { subtype: v })} field="subtype" />
          <Select label={FIELD_NAMES_RU.color} options={COLORS} value={product.color} onChange={(v) => onUpdate(index, { color: v })} field="color" />
          <Select label={FIELD_NAMES_RU.pattern} options={PATTERNS} value={product.pattern} onChange={(v) => onUpdate(index, { pattern: v })} field="pattern" />
          <Select label={FIELD_NAMES_RU.material} options={MATERIALS} value={product.material} onChange={(v) => onUpdate(index, { material: v })} field="material" />
          <Select label={FIELD_NAMES_RU.gender} options={GENDERS} value={product.gender} onChange={(v) => onUpdate(index, { gender: v })} field="gender" />
          <Select label={FIELD_NAMES_RU.fit} options={FITS} value={product.fit} onChange={(v) => onUpdate(index, { fit: v })} field="fit" />
          <Select label={FIELD_NAMES_RU.formality} options={FORMALITIES} value={product.formality} onChange={(v) => onUpdate(index, { formality: v })} field="formality" />

          <div className="col-span-2 lg:col-span-3">
            <MultiSelect label={FIELD_NAMES_RU.season} options={SEASONS} value={product.season} onChange={(v) => onUpdate(index, { season: v })} field="season" />
          </div>
          <div className="col-span-2 lg:col-span-3">
            <MultiSelect label={FIELD_NAMES_RU.style} options={STYLES} value={product.style} onChange={(v) => onUpdate(index, { style: v })} field="style" />
          </div>
          <div className="col-span-2 lg:col-span-3">
            <MultiSelect label={FIELD_NAMES_RU.occasion} options={OCCASIONS} value={product.occasion} onChange={(v) => onUpdate(index, { occasion: v })} field="occasion" />
          </div>
        </div>
      </div>
    </div>
  );
}
