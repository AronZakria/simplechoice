'use client';

import { labelRu } from '@/lib/constants';

interface MultiSelectProps {
  label: string;
  options: readonly string[];
  value: string[];
  onChange: (value: string[]) => void;
  field: string;
}

export default function MultiSelect({ label, options, value, onChange, field }: MultiSelectProps) {
  const toggle = (opt: string) => {
    if (value.includes(opt)) {
      onChange(value.filter((v) => v !== opt));
    } else {
      onChange([...value, opt]);
    }
  };

  return (
    <div>
      <label className="block text-[13px] text-muted mb-1">{label}</label>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const selected = value.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => toggle(opt)}
              className={`px-3 py-1 text-[13px] border transition-colors ${
                selected
                  ? 'border-accent text-accent'
                  : 'border-muted/30 text-muted hover:border-primary hover:text-primary'
              }`}
            >
              {labelRu(opt, field)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
