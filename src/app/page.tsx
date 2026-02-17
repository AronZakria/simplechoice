'use client';

import { useState, useEffect, useCallback } from 'react';
import SearchBar from '@/components/SearchBar';
import ProductGrid from '@/components/ProductGrid';
import ProductModal from '@/components/ProductModal';
import Pagination from '@/components/Pagination';

interface ProductData {
  id: string;
  name: string;
  image_url: string;
  [key: string]: unknown;
}

export default function Home() {
  const [products, setProducts] = useState<ProductData[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState<ProductData | null>(null);
  const [query, setQuery] = useState('');
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [resultCount, setResultCount] = useState<number | null>(null);

  const loadCatalog = useCallback(async (p: number) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/catalog?page=${p}`);
      const data = await res.json();
      setProducts(data.products);
      setTotalPages(data.total_pages);
      setPage(p);
      setResultCount(null);
    } catch {
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog(1);
  }, [loadCatalog]);

  const handleSearch = async (text: string) => {
    if (!text.trim()) {
      setIsSearchMode(false);
      loadCatalog(1);
      return;
    }

    setIsLoading(true);
    setIsSearchMode(true);

    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text, page: 1 }),
      });
      const data = await res.json();
      setProducts(data.products || []);
      setTotalPages(data.total_pages || 1);
      setPage(1);
      setResultCount(data.total ?? 0);
    } catch {
      setProducts([]);
      setResultCount(0);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchPage = async (p: number) => {
    if (!isSearchMode) {
      loadCatalog(p);
      return;
    }

    setIsLoading(true);
    try {
      if (imagePreview) {
        // Image search doesn't support paging through query text
        // Just update page for catalog
        loadCatalog(p);
      } else {
        const res = await fetch('/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query, page: p }),
        });
        const data = await res.json();
        setProducts(data.products || []);
        setTotalPages(data.total_pages || 1);
        setPage(p);
        setResultCount(data.total ?? 0);
      }
    } catch {
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageSearch = async (file: File) => {
    setIsLoading(true);
    setIsSearchMode(true);
    setImagePreview(URL.createObjectURL(file));

    try {
      const fd = new FormData();
      fd.append('image', file);

      const res = await fetch('/api/search-image', { method: 'POST', body: fd });
      const data = await res.json();
      setProducts(data.products || []);
      setTotalPages(data.total_pages || 1);
      setPage(1);
      setResultCount(data.total ?? 0);
    } catch {
      setProducts([]);
      setResultCount(0);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearImage = () => {
    setImagePreview(null);
    setIsSearchMode(false);
    setQuery('');
    setResultCount(null);
    loadCatalog(1);
  };

  const handleQueryChange = (val: string) => {
    setQuery(val);
    if (val === '' && isSearchMode && !imagePreview) {
      setIsSearchMode(false);
      setResultCount(null);
      loadCatalog(1);
    }
  };

  return (
    <main className="max-w-[1200px] mx-auto">
      <SearchBar
        query={query}
        onQueryChange={handleQueryChange}
        onSearch={handleSearch}
        onImageSearch={handleImageSearch}
        imagePreview={imagePreview}
        onClearImage={handleClearImage}
        isLoading={isLoading}
      />

      {/* Result count */}
      {resultCount !== null && (
        <p className="text-center text-[13px] text-muted mb-4">
          Найдено {resultCount} результатов
        </p>
      )}

      {/* Catalog grid */}
      <div className="px-6 mt-15">
        <ProductGrid
          products={products}
          onProductClick={setSelectedProduct}
        />
      </div>

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={handleSearchPage}
      />

      {/* Modal */}
      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </main>
  );
}
