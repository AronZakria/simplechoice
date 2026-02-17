'use client';

import { useState } from 'react';
import ManualUpload from '@/components/admin/ManualUpload';
import BulkUpload from '@/components/admin/BulkUpload';

const TABS = ['Ручной режим', 'AI загрузка'] as const;

export default function AdminPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Ручной режим');

  return (
    <main className="max-w-[1200px] mx-auto px-6 py-12">
      <h1 className="text-[28px] font-light tracking-[0.05em] text-primary mb-8">Админка</h1>

      {/* Tabs */}
      <div className="flex gap-8 mb-10">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`pb-2 text-[14px] transition-colors ${
              tab === t
                ? 'text-primary border-b-2 border-accent'
                : 'text-muted hover:text-primary'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Content */}
      {tab === 'Ручной режим' ? (
        <ManualUpload />
      ) : (
        <BulkUpload />
      )}
    </main>
  );
}
