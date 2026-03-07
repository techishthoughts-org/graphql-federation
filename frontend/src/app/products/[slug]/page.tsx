"use client";

import { use } from "react";
import { useQuery } from "@apollo/client";
import { GET_PRODUCT } from "@/lib/graphql/queries";
import { useCart } from "@/lib/cart-store";
import { useAuth } from "@/lib/auth-context";
import ReviewList from "@/components/ReviewList";
import ReviewForm from "@/components/ReviewForm";

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { data, loading, error } = useQuery(GET_PRODUCT, {
    variables: { slug },
  });
  const { addItem } = useCart();
  const { user } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-pulse">
          <div className="aspect-square rounded-xl bg-gray-200" />
          <div className="space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4" />
            <div className="h-8 bg-gray-200 rounded w-3/4" />
            <div className="h-4 bg-gray-200 rounded w-full" />
            <div className="h-4 bg-gray-200 rounded w-2/3" />
            <div className="h-10 bg-gray-200 rounded w-1/3 mt-8" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data?.productBySlug) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="text-2xl font-bold">Product not found</h1>
        <p className="mt-2 text-[var(--color-muted)]">
          The product you are looking for does not exist.
        </p>
      </div>
    );
  }

  const product = data.productBySlug;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="aspect-square rounded-xl bg-gray-100 overflow-hidden">
          <img
            src={
              product.imageUrl ||
              "https://via.placeholder.com/600x600?text=Product"
            }
            alt={product.name}
            className="h-full w-full object-cover"
          />
        </div>

        <div>
          {product.category && (
            <p className="text-sm font-medium text-[var(--color-accent)] uppercase tracking-wide">
              {product.category.name}
            </p>
          )}
          <h1 className="mt-2 text-3xl font-bold">{product.name}</h1>

          {product.averageRating != null && product.averageRating > 0 && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <svg
                    key={star}
                    className={`w-5 h-5 ${
                      star <= Math.round(product.averageRating)
                        ? "text-yellow-400"
                        : "text-gray-200"
                    }`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <span className="text-sm text-[var(--color-muted)]">
                {product.averageRating.toFixed(1)} ({product.reviews?.length ?? 0}{" "}
                reviews)
              </span>
            </div>
          )}

          <p className="mt-4 text-[var(--color-muted)] leading-relaxed">
            {product.description}
          </p>

          <div className="mt-6 flex items-baseline gap-2">
            <span className="text-3xl font-bold">
              ${product.price.toFixed(2)}
            </span>
            {product.inventory && (
              <span
                className={`ml-4 text-sm font-medium ${
                  product.inventory.inStock
                    ? "text-[var(--color-success)]"
                    : "text-[var(--color-error)]"
                }`}
              >
                {product.inventory.inStock
                  ? `${product.inventory.available} in stock`
                  : "Out of stock"}
              </span>
            )}
          </div>

          <button
            onClick={() => addItem(product)}
            disabled={product.inventory && !product.inventory.inStock}
            className="mt-6 w-full sm:w-auto rounded-lg bg-[var(--color-accent)] px-8 py-3 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Add to Cart
          </button>
        </div>
      </div>

      <section className="mt-16">
        <h2 className="text-xl font-bold mb-6">Customer Reviews</h2>

        {user && (
          <div className="mb-8 p-6 rounded-xl border border-[var(--color-border)]">
            <h3 className="font-semibold mb-4">Write a Review</h3>
            <ReviewForm productId={product.id} productSlug={slug} />
          </div>
        )}

        <ReviewList reviews={product.reviews ?? []} />
      </section>
    </div>
  );
}
