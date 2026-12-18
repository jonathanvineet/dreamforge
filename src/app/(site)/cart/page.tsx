import type { Metadata } from "next";
import { CartCheckout } from "./CartCheckout";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function CartPage() {
  return (
    <section className="bg-ground pb-[var(--rhythm)] pt-28 sm:pt-32 lg:pt-36" aria-labelledby="cart-title">
      <div className="wrap">
        <CartCheckout />
      </div>
    </section>
  );
}
