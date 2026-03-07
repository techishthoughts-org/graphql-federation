"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-store";
import CartItemRow from "@/components/CartItemRow";

export default function CartPage() {
  const { items, getTotal, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16 text-center">
        <svg
          className="mx-auto w-16 h-16 text-gray-300"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1}
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
          />
        </svg>
        <h1 className="mt-4 text-2xl font-bold">Your cart is empty</h1>
        <p className="mt-2 text-[var(--color-muted)]">
          Add some products to get started.
        </p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-lg bg-[var(--color-accent)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)] transition-colors"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Shopping Cart</h1>
        <button
          onClick={clearCart}
          className="text-sm text-[var(--color-muted)] hover:text-[var(--color-error)] transition-colors"
        >
          Clear cart
        </button>
      </div>

      <div>
        {items.map((item) => (
          <CartItemRow key={item.product.id} item={item} />
        ))}
      </div>

      <div className="mt-8 rounded-xl border border-[var(--color-border)] p-6">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-[var(--color-muted)]">
            Subtotal ({items.length} items)
          </span>
          <span className="font-medium">${getTotal().toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between text-sm mb-4">
          <span className="text-[var(--color-muted)]">Shipping</span>
          <span className="font-medium text-[var(--color-success)]">Free</span>
        </div>
        <div className="border-t border-[var(--color-border)] pt-4 flex items-center justify-between">
          <span className="text-lg font-bold">Total</span>
          <span className="text-lg font-bold">${getTotal().toFixed(2)}</span>
        </div>

        <Link
          href="/checkout"
          className="mt-6 block w-full rounded-lg bg-[var(--color-accent)] px-6 py-3 text-center text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)] transition-colors"
        >
          Proceed to Checkout
        </Link>
      </div>
    </div>
  );
}
