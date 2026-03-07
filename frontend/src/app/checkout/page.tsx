"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@apollo/client";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { CREATE_ORDER } from "@/lib/graphql/mutations";
import { useCart } from "@/lib/cart-store";
import { useAuth } from "@/lib/auth-context";
import ProtectedRoute from "@/components/ProtectedRoute";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "pk_test_placeholder",
);

function CheckoutForm() {
  const router = useRouter();
  const stripe = useStripe();
  const elements = useElements();
  const { items, getTotal, clearCart } = useCart();
  const [createOrder, { loading: orderLoading }] = useMutation(CREATE_ORDER);

  const [address, setAddress] = useState({
    street: "",
    city: "",
    state: "",
    zipCode: "",
    country: "US",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddressChange = (field: string, value: string) => {
    setAddress((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!stripe || !elements) return;

    setSubmitting(true);

    try {
      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        setError("Card element not found.");
        setSubmitting(false);
        return;
      }

      const { error: stripeError, paymentMethod } =
        await stripe.createPaymentMethod({
          type: "card",
          card: cardElement,
        });

      if (stripeError) {
        setError(stripeError.message ?? "Payment failed.");
        setSubmitting(false);
        return;
      }

      await createOrder({
        variables: {
          input: {
            items: items.map((i) => ({
              productId: i.product.id,
              quantity: i.quantity,
              unitPrice: i.product.price,
            })),
            shippingAddress: address,
            paymentMethodId: paymentMethod.id,
          },
        },
      });

      clearCart();
      router.push("/orders");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-[var(--color-muted)]">Your cart is empty.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section>
        <h2 className="text-lg font-semibold mb-4">Shipping Address</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="street"
              className="block text-sm font-medium mb-1"
            >
              Street Address
            </label>
            <input
              id="street"
              required
              value={address.street}
              onChange={(e) => handleAddressChange("street", e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
            />
          </div>
          <div>
            <label htmlFor="city" className="block text-sm font-medium mb-1">
              City
            </label>
            <input
              id="city"
              required
              value={address.city}
              onChange={(e) => handleAddressChange("city", e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
            />
          </div>
          <div>
            <label htmlFor="state" className="block text-sm font-medium mb-1">
              State
            </label>
            <input
              id="state"
              required
              value={address.state}
              onChange={(e) => handleAddressChange("state", e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
            />
          </div>
          <div>
            <label
              htmlFor="zipCode"
              className="block text-sm font-medium mb-1"
            >
              ZIP Code
            </label>
            <input
              id="zipCode"
              required
              value={address.zipCode}
              onChange={(e) => handleAddressChange("zipCode", e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
            />
          </div>
          <div>
            <label
              htmlFor="country"
              className="block text-sm font-medium mb-1"
            >
              Country
            </label>
            <select
              id="country"
              value={address.country}
              onChange={(e) => handleAddressChange("country", e.target.value)}
              className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]"
            >
              <option value="US">United States</option>
              <option value="CA">Canada</option>
              <option value="GB">United Kingdom</option>
              <option value="BR">Brazil</option>
            </select>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-4">Payment</h2>
        <div className="rounded-lg border border-[var(--color-border)] p-4">
          <CardElement
            options={{
              style: {
                base: {
                  fontSize: "14px",
                  color: "#0f172a",
                  "::placeholder": { color: "#94a3b8" },
                },
              },
            }}
          />
        </div>
        <p className="mt-2 text-xs text-[var(--color-muted)]">
          Use test card 4242 4242 4242 4242 with any future date and CVC.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-4">Order Summary</h2>
        <div className="rounded-xl border border-[var(--color-border)] divide-y divide-[var(--color-border)]">
          {items.map((item) => (
            <div key={item.product.id} className="flex items-center gap-3 p-4">
              <div className="h-12 w-12 flex-shrink-0 rounded-md bg-gray-100 overflow-hidden">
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
                  Qty: {item.quantity}
                </p>
              </div>
              <p className="text-sm font-medium">
                ${(item.product.price * item.quantity).toFixed(2)}
              </p>
            </div>
          ))}
          <div className="p-4 flex items-center justify-between font-bold">
            <span>Total</span>
            <span>${getTotal().toFixed(2)}</span>
          </div>
        </div>
      </section>

      {error && (
        <p className="text-sm text-[var(--color-error)]">{error}</p>
      )}

      <button
        type="submit"
        disabled={submitting || orderLoading || !stripe}
        className="w-full rounded-lg bg-[var(--color-accent)] py-3 text-sm font-semibold text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-50 transition-colors"
      >
        {submitting || orderLoading ? "Processing..." : `Pay $${getTotal().toFixed(2)}`}
      </button>
    </form>
  );
}

export default function CheckoutPage() {
  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold mb-8">Checkout</h1>
        <Elements stripe={stripePromise}>
          <CheckoutForm />
        </Elements>
      </div>
    </ProtectedRoute>
  );
}
