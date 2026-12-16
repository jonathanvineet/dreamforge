import type { Metadata } from "next";
import { CartCheckout } from "./CartCheckout";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function CartPage() {
  return (
    <section className="bg-ground pb-[var(--rhythm)] pt-28 sm:pt-32 lg:pt-36" aria-labelledby="cart-title">
      <div className="wrap">
        <div className="mb-9 grid gap-4">
          <h1 id="cart-title" className="h1">Your cart</h1>
          <p className="lead">Review your prints and tell us where to deliver them.</p>
        </div>
        <CartCheckout />
      </div>
    </section>
  );
}
