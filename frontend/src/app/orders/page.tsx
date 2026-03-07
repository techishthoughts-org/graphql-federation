"use client";

import { useQuery } from "@apollo/client";
import { GET_MY_ORDERS } from "@/lib/graphql/queries";
import OrderCard from "@/components/OrderCard";
import ProtectedRoute from "@/components/ProtectedRoute";
import type { Order } from "@/types";

export default function OrdersPage() {
  const { data, loading } = useQuery(GET_MY_ORDERS);

  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold mb-8">My Orders</h1>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-[var(--color-border)] p-6 animate-pulse"
              >
                <div className="flex justify-between mb-4">
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-200 rounded w-16" />
                    <div className="h-4 bg-gray-200 rounded w-24" />
                  </div>
                  <div className="h-6 bg-gray-200 rounded w-20" />
                </div>
                <div className="h-12 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        ) : data?.myOrders?.length > 0 ? (
          <div className="space-y-4">
            {data.myOrders.map((order: Order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <p className="text-[var(--color-muted)]">
              You haven&apos;t placed any orders yet.
            </p>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
