'use client';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="flex justify-center gap-6 mt-12 mb-20">
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          className={`text-[16px] font-light transition-colors ${
            p === currentPage ? 'text-accent' : 'text-primary hover:text-accent'
          }`}
        >
          {p}
        </button>
      ))}
    </div>
  );
}
