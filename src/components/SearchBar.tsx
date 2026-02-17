'use client';

import { useRef, useState, type DragEvent } from 'react';

interface SearchBarProps {
  query: string;
  onQueryChange: (query: string) => void;
  onSearch: (query: string) => void;
  onImageSearch: (file: File) => void;
  imagePreview: string | null;
  onClearImage: () => void;
  isLoading: boolean;
}

export default function SearchBar({
  query,
  onQueryChange,
  onSearch,
  onImageSearch,
  imagePreview,
  onClearImage,
  isLoading,
}: SearchBarProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const validTypes = ['image/jpeg', 'image/png', 'image/webp'];

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (!file || !validTypes.includes(file.type) || file.size > 5 * 1024 * 1024) return;
    onImageSearch(file);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && query.trim()) {
      onSearch(query.trim());
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!validTypes.includes(file.type) || file.size > 5 * 1024 * 1024) return;

    onImageSearch(file);
    // Reset input so the same file can be re-selected
    e.target.value = '';
  };

  return (
    <div
      className="py-20 flex flex-col items-center px-6"
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      <h1 className="text-[48px] md:text-[48px] text-[32px] font-light tracking-[0.05em] text-primary text-center">
        Найдите свой стиль
      </h1>

      <div className={`mt-8 w-full max-w-[480px] md:max-w-[480px] relative transition-colors ${dragOver ? 'border-b-2 border-accent' : ''}`}>
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={dragOver ? 'Отпустите фото для поиска' : 'Опишите что ищете или перетащите фото'}
          className="w-full bg-transparent border-0 border-b border-primary pb-2 pr-10 text-[20px] font-light text-primary outline-none focus:border-accent transition-colors placeholder:text-muted"
        />

        {/* Camera icon or image preview */}
        <div className="absolute right-0 bottom-2">
          {imagePreview ? (
            <button
              onClick={onClearImage}
              className="w-8 h-8 rounded-full overflow-hidden"
            >
              <img src={imagePreview} alt="" className="w-full h-full object-cover" />
            </button>
          ) : (
            <button
              onClick={() => fileRef.current?.click()}
              className="text-muted hover:text-primary transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            </button>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Loading bar */}
        {isLoading && (
          <div className="absolute left-0 right-0 bottom-[-2px] h-[2px] overflow-hidden">
            <div className="loading-bar h-full bg-accent" />
          </div>
        )}
      </div>
    </div>
  );
}
