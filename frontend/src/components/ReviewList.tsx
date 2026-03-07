"use client";

import type { Review } from "@/types";

function StarDisplay({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          className={`w-4 h-4 ${star <= rating ? "text-yellow-400" : "text-gray-200"}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

export default function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return (
      <p className="text-[var(--color-muted)] text-sm py-4">
        No reviews yet. Be the first to review this product.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {reviews.map((review) => (
        <div
          key={review.id}
          className="border-b border-[var(--color-border)] pb-6 last:border-0"
        >
          <div className="flex items-start justify-between">
            <div>
              <StarDisplay rating={review.rating} />
              <h4 className="mt-1 font-semibold text-sm">{review.title}</h4>
            </div>
            <span className="text-xs text-[var(--color-muted)]">
              {new Date(review.createdAt).toLocaleDateString()}
            </span>
          </div>
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            {review.body}
          </p>
          <p className="mt-2 text-xs text-[var(--color-muted)]">
            by {review.user.name}
          </p>
        </div>
      ))}
    </div>
  );
}
