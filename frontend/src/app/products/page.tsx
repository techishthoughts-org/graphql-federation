"use client";

import { useState, useEffect } from "react";
import { useQuery, useLazyQuery } from "@apollo/client";
import { GET_PRODUCTS, SEARCH_PRODUCTS } from "@/lib/graphql/queries";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/types";

export default function ProductsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedTerm, setDebouncedTerm] = useState("");

  const { data: allData, loading: allLoading } = useQuery(GET_PRODUCTS, {
    variables: { limit: 50 },
  });

  const [searchProducts, { data: searchData, loading: searchLoading }] =
    useLazyQuery(SEARCH_PRODUCTS);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedTerm(searchTerm), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    if (debouncedTerm.trim().length > 0) {
      searchProducts({
        variables: { query: debouncedTerm, limit: 50 },
      });
    }
  }, [debouncedTerm, searchProducts]);

  const isSearching = debouncedTerm.trim().length > 0;
  const products: Product[] = isSearching
    ? searchData?.searchProducts ?? []
    : allData?.products ?? [];
  const loading = isSearching ? searchLoading : allLoading;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Products</h1>
        <div className="mt-4 max-w-md">
          <div className="relative">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-muted)]"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
              />
            </svg>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products..."
              className="w-full rounded-lg border border-[var(--color-border)] pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-[var(--color-border)] overflow-hidden animate-pulse"
            >
              <div className="aspect-square bg-gray-200" />
              <div className="p-4 space-y-3">
                <div className="h-3 bg-gray-200 rounded w-1/3" />
                <div className="h-4 bg-gray-200 rounded w-2/3" />
                <div className="h-3 bg-gray-200 rounded w-full" />
                <div className="h-5 bg-gray-200 rounded w-1/4" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <p className="text-center text-[var(--color-muted)] py-16">
          {isSearching
            ? `No products found for "${debouncedTerm}".`
            : "No products available."}
        </p>
      )}
    </div>
  );
}
