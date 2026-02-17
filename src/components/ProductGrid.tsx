'use client';

import ProductCard from './ProductCard';

interface ProductData {
  id: string;
  name: string;
  image_url: string;
  [key: string]: unknown;
}

interface ProductGridProps {
  products: ProductData[];
  onProductClick: (product: ProductData) => void;
}

export default function ProductGrid({ products, onProductClick }: ProductGridProps) {
  if (products.length === 0) {
    return (
      <p className="text-center text-[16px] text-muted py-20">
        Ничего не найдено. Попробуйте другой запрос
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {products.map((p) => (
        <ProductCard
          key={p.id}
          id={p.id}
          name={p.name}
          imageUrl={p.image_url}
          onClick={() => onProductClick(p)}
        />
      ))}
    </div>
  );
}
