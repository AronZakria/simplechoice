'use client';

import { labelRu } from '@/lib/constants';

interface SelectProps {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  field: string;
  placeholder?: string;
}

export default function Select({ label, options, value, onChange, field, placeholder }: SelectProps) {
  return (
    <div>
      <label className="block text-[13px] text-muted mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent border-0 border-b border-primary pb-1 text-[14px] text-primary outline-none focus:border-accent transition-colors cursor-pointer appearance-none"
      >
        <option value="">{placeholder ?? 'Выберите'}</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {labelRu(opt, field)}
          </option>
        ))}
      </select>
    </div>
  );
}
