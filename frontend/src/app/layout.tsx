import type { Metadata } from "next";
import "./globals.css";
import { ApolloWrapper } from "@/lib/apollo-provider";
import { AuthProvider } from "@/lib/auth-context";
import { CartProvider } from "@/lib/cart-store";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "ShopFed - GraphQL Federation Store",
  description: "E-commerce storefront powered by GraphQL Federation",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <ApolloWrapper>
          <AuthProvider>
            <CartProvider>
              <Header />
              <main className="flex-1">{children}</main>
              <footer className="border-t border-[var(--color-border)] py-8 mt-16">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center text-sm text-[var(--color-muted)]">
                  ShopFed &mdash; GraphQL Federation E-Commerce Demo
                </div>
              </footer>
            </CartProvider>
          </AuthProvider>
        </ApolloWrapper>
      </body>
    </html>
  );
}
