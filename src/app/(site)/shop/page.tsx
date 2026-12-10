import Link from "next/link";
import type { Metadata } from "next";
import { Arrow, CtaBand, DotChapter, PageHero } from "@/components/site/ui";
import { Shop } from "./Shop";

export const metadata: Metadata = {
  title: "Shop: 3D printed gifts, figures and desk pieces",
  description: "3D printed desk accessories, decor, gifts and collectibles, printed to order in Chennai. Choose the colour and finish, or ask for a custom piece.",
  alternates: { canonical: "/shop" },
};

const CUSTOM = ["Lithophanes from your photos", "Name plates and personalised gifts", "Trophies and awards", "Bulk merchandise for events", "Replacement parts and brackets"];

export default function ShopPage() {
  return (
    <>
      <PageHero
        eyebrow="Shop"
        title="Printed to order in our workshop."
        lead="Desk pieces, decor, gifts and figures. Pick a colour and a finish; each one is printed, cleaned and checked before it ships."
        shape="bag"
        actions={
          <>
            <a href="#catalogue" className="btn btn-primary">Browse the prints <Arrow /></a>
            <Link href="/quote" className="btn btn-ghost">Print your own model</Link>
          </>
        }
      />

      <section id="catalogue" className="pb-[var(--rhythm)]" aria-label="Catalogue">
        <div className="wrap"><Shop /></div>
      </section>

      <DotChapter id="custom" shape="cube" side="right" eyebrow="Made for you" title="Want something that isn't here?" lead="Send a sketch, a photo or a model. We design it, print a sample and send you a picture before the full run.">
        <ul className="rows">
          {CUSTOM.map((c) => <li key={c} className="py-3.5 text-[17px] text-ink">{c}</li>)}
        </ul>
        <Link href="/contact?service=fabrication" className="btn btn-ghost w-fit">Ask for a custom piece <Arrow /></Link>
      </DotChapter>

      <CtaBand title="Have a model of your own?" soft="Upload it for an instant estimate." action="Upload a model" href="/quote" shape="printer" />
    </>
  );
}
