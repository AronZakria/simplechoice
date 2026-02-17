'use client';

import { useState, useRef, type DragEvent } from 'react';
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
import Select from '@/components/ui/Select';
import MultiSelect from '@/components/ui/MultiSelect';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function ManualUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [subtype, setSubtype] = useState('');
  const [color, setColor] = useState('');
  const [pattern, setPattern] = useState('');
  const [material, setMaterial] = useState('');
  const [season, setSeason] = useState<string[]>([]);
  const [style, setStyle] = useState<string[]>([]);
  const [gender, setGender] = useState('');
  const [fit, setFit] = useState('');
  const [occasion, setOccasion] = useState<string[]>([]);
  const [formality, setFormality] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const subtypeOptions = category ? SUBTYPES[category as Category] : [];

  const handleFile = (f: File) => {
    if (!ACCEPTED_TYPES.includes(f.type)) {
      setMessage({ type: 'err', text: 'Формат: JPEG, PNG или WebP' });
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setMessage({ type: 'err', text: 'Максимальный размер файла — 5 МБ' });
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setMessage(null);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleCategoryChange = (val: string) => {
    setCategory(val);
    setSubtype('');
  };

  const handleSubmit = async () => {
    if (!file) {
      setMessage({ type: 'err', text: 'Загрузите изображение' });
      return;
    }

    setLoading(true);
    setMessage(null);

    const fd = new FormData();
    fd.append('image', file);
    fd.append('name', name);
    fd.append('category', category);
    fd.append('subtype', subtype);
    fd.append('color', color);
    fd.append('pattern', pattern);
    fd.append('material', material);
    fd.append('season', JSON.stringify(season));
    fd.append('style', JSON.stringify(style));
    fd.append('gender', gender);
    fd.append('fit', fit);
    fd.append('occasion', JSON.stringify(occasion));
    fd.append('formality', formality);

    try {
      const res = await fetch('/api/admin/upload-single', { method: 'POST', body: fd });
      const data = await res.json();

      if (res.ok) {
        setMessage({ type: 'ok', text: `Товар "${data.name}" добавлен` });
        // reset
        setFile(null);
        setPreview(null);
        setName('');
        setCategory('');
        setSubtype('');
        setColor('');
        setPattern('');
        setMaterial('');
        setSeason([]);
        setStyle([]);
        setGender('');
        setFit('');
        setOccasion([]);
        setFormality('');
      } else {
        setMessage({ type: 'err', text: data.error || 'Ошибка сервера' });
      }
    } catch {
      setMessage({ type: 'err', text: 'Ошибка сети' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-10">
      {/* Left — image */}
      <div className="lg:w-1/3">
        <div
          className={`aspect-[3/4] border border-dashed flex items-center justify-center cursor-pointer transition-colors ${
            dragOver ? 'border-accent' : 'border-muted/40'
          }`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
        >
          {preview ? (
            <img src={preview} alt="Превью" className="w-full h-full object-cover" />
          ) : (
            <span className="text-muted text-[14px]">Перетащите или нажмите</span>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
        />
      </div>

      {/* Right — fields */}
      <div className="flex-1 space-y-4">
        {/* Name */}
        <div>
          <label className="block text-[13px] text-muted mb-1">Название</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Шерстяной пиджак"
            className="w-full bg-transparent border-0 border-b border-primary pb-1 text-[14px] text-primary outline-none focus:border-accent transition-colors placeholder:text-muted"
          />
        </div>

        <Select label={FIELD_NAMES_RU.category} options={CATEGORIES} value={category} onChange={handleCategoryChange} field="category" />
        <Select label={FIELD_NAMES_RU.subtype} options={subtypeOptions} value={subtype} onChange={setSubtype} field="subtype" />
        <Select label={FIELD_NAMES_RU.color} options={COLORS} value={color} onChange={setColor} field="color" />
        <Select label={FIELD_NAMES_RU.pattern} options={PATTERNS} value={pattern} onChange={setPattern} field="pattern" />
        <Select label={FIELD_NAMES_RU.material} options={MATERIALS} value={material} onChange={setMaterial} field="material" />
        <MultiSelect label={FIELD_NAMES_RU.season} options={SEASONS} value={season} onChange={setSeason} field="season" />
        <MultiSelect label={FIELD_NAMES_RU.style} options={STYLES} value={style} onChange={setStyle} field="style" />
        <Select label={FIELD_NAMES_RU.gender} options={GENDERS} value={gender} onChange={setGender} field="gender" />
        <Select label={FIELD_NAMES_RU.fit} options={FITS} value={fit} onChange={setFit} field="fit" />
        <MultiSelect label={FIELD_NAMES_RU.occasion} options={OCCASIONS} value={occasion} onChange={setOccasion} field="occasion" />
        <Select label={FIELD_NAMES_RU.formality} options={FORMALITIES} value={formality} onChange={setFormality} field="formality" />

        {message && (
          <p className={`text-[13px] ${message.type === 'ok' ? 'text-accent' : 'text-red-600'}`}>
            {message.text}
          </p>
        )}

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="border border-primary px-8 py-2 text-[14px] text-primary hover:border-accent hover:text-accent transition-colors disabled:opacity-40"
        >
          {loading ? 'Загрузка...' : 'Добавить'}
        </button>
      </div>
    </div>
  );
}
