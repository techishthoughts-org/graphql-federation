"use client";

import { useCart } from "@/lib/cart-store";
import type { CartItem } from "@/types";

export default function CartItemRow({ item }: { item: CartItem }) {
  const { updateQuantity, removeItem } = useCart();

  return (
    <div className="flex items-center gap-4 py-4 border-b border-[var(--color-border)]">
      <div className="h-20 w-20 flex-shrink-0 rounded-lg bg-gray-100 overflow-hidden">
        <img
          src={
            item.product.imageUrl ||
            "https://via.placeholder.com/80x80?text=Product"
          }
          alt={item.product.name}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="font-medium text-sm truncate">{item.product.name}</h3>
        <p className="text-sm text-[var(--color-muted)]">
          ${item.product.price.toFixed(2)}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
          className="w-8 h-8 rounded-md border border-[var(--color-border)] flex items-center justify-center text-sm hover:bg-gray-50 transition-colors"
        >
          -
        </button>
        <span className="w-8 text-center text-sm font-medium">
          {item.quantity}
        </span>
        <button
          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
          className="w-8 h-8 rounded-md border border-[var(--color-border)] flex items-center justify-center text-sm hover:bg-gray-50 transition-colors"
        >
          +
        </button>
      </div>

      <div className="w-20 text-right">
        <p className="font-medium text-sm">
          ${(item.product.price * item.quantity).toFixed(2)}
        </p>
      </div>

      <button
        onClick={() => removeItem(item.product.id)}
        className="text-[var(--color-muted)] hover:text-[var(--color-error)] transition-colors"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
          className="w-5 h-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
          />
        </svg>
      </button>
    </div>
  );
}
