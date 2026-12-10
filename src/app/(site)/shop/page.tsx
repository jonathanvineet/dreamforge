import Link from "next/link";
import type { Metadata } from "next";
import { Arrow, Eyebrow } from "@/components/site/ui";
import { Shop } from "./Shop";

export const metadata: Metadata = {
  title: "Shop: 3D printed gifts, figures and desk pieces",
  description: "3D printed desk accessories, decor, gifts and collectibles, printed to order in Chennai. Choose the colour and finish, or ask for a custom piece.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage() {
  return (
    <section className="pb-[var(--rhythm)] pt-[calc(var(--rhythm)+24px)] md:pt-[calc(var(--rhythm)+48px)]">
      <div className="wrap">
        <div className="mb-10 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="enter grid gap-6 lg:col-span-7">
            <Eyebrow>Shop</Eyebrow>
            <h1 className="h1">Printed to order in our workshop.</h1>
            <p className="lead">Desk pieces, decor, gifts and figures. Pick a colour and a finish; each one is printed, cleaned and checked before it ships.</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-4 lg:col-start-9 lg:justify-end">
            <Link href="/quote" className="btn btn-ghost">Print your own model <Arrow /></Link>
          </div>
        </div>
        <Shop />
      </div>
    </section>
  );
}
