"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client";
import { CREATE_REVIEW } from "@/lib/graphql/mutations";
import { GET_PRODUCT } from "@/lib/graphql/queries";

interface ReviewFormProps {
  productId: string;
  productSlug: string;
}

export default function ReviewForm({ productId, productSlug }: ReviewFormProps) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [hoverRating, setHoverRating] = useState(0);

  const [createReview, { loading, error }] = useMutation(CREATE_REVIEW, {
    refetchQueries: [
      { query: GET_PRODUCT, variables: { slug: productSlug } },
    ],
    onCompleted: () => {
      setTitle("");
      setBody("");
      setRating(5);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createReview({
      variables: {
        input: { productId, rating, title, body },
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Rating</label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              className="focus:outline-none"
            >
              <svg
                className={`w-6 h-6 transition-colors ${
                  star <= (hoverRating || rating)
                    ? "text-yellow-400"
                    : "text-gray-200"
                }`}
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="review-title" className="block text-sm font-medium mb-1">
          Title
        </label>
        <input
          id="review-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
          placeholder="Summarize your experience"
        />
      </div>

      <div>
        <label htmlFor="review-body" className="block text-sm font-medium mb-1">
          Review
        </label>
        <textarea
          id="review-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          rows={4}
          className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
          placeholder="What did you like or dislike?"
        />
      </div>

      {error && (
        <p className="text-sm text-[var(--color-error)]">
          Failed to submit review. Please try again.
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-[var(--color-accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-50 transition-colors"
      >
        {loading ? "Submitting..." : "Submit Review"}
      </button>
    </form>
  );
}
