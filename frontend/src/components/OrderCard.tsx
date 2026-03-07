"use client";

import type { Order } from "@/types";

const statusColors: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  PROCESSING: "bg-indigo-100 text-indigo-800",
  SHIPPED: "bg-purple-100 text-purple-800",
  DELIVERED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
};

export default function OrderCard({ order }: { order: Order }) {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-white p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-xs text-[var(--color-muted)]">Order</p>
          <p className="font-mono text-sm font-medium">
            #{order.id.slice(0, 8)}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[order.status] ?? "bg-gray-100 text-gray-800"}`}
        >
          {order.status}
        </span>
      </div>

      <div className="space-y-3">
        {order.items.map((item) => (
          <div key={item.id} className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-md bg-gray-100 overflow-hidden flex-shrink-0">
              <img
                src={
                  item.product.imageUrl ||
                  "https://via.placeholder.com/48x48?text=Item"
                }
                alt={item.product.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {item.product.name}
              </p>
              <p className="text-xs text-[var(--color-muted)]">
                Qty: {item.quantity} x ${item.unitPrice.toFixed(2)}
              </p>
            </div>
            <p className="text-sm font-medium">
              ${item.totalPrice.toFixed(2)}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-[var(--color-border)] flex items-center justify-between">
        <p className="text-xs text-[var(--color-muted)]">
          {new Date(order.createdAt).toLocaleDateString()}
        </p>
        <p className="font-semibold">
          Total: ${order.totalAmount.toFixed(2)}
        </p>
      </div>
    </div>
  );
}
