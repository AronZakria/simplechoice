'use client';

import Image from 'next/image';

interface ProductCardProps {
  id: string;
  name: string;
  imageUrl: string;
  onClick: () => void;
}

export default function ProductCard({ name, imageUrl, onClick }: ProductCardProps) {
  return (
    <div
      onClick={onClick}
      className="cursor-pointer group"
    >
      <div className="aspect-[3/4] relative overflow-hidden">
        <Image
          src={imageUrl}
          alt={name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
      <p className="text-[16px] text-primary mt-3">{name}</p>
    </div>
  );
}
