import { Suspense } from "react";
import type { Metadata } from "next";
import { Arrow, CtaBand, DotChapter, PageHero } from "@/components/site/ui";
import { Quote } from "./Quote";

export const metadata: Metadata = {
  title: "3D print quote: upload an STL for a price",
  description: "Upload an STL and get a sliced price for 3D printing in PLA, with print time and material. Printed and finished in Chennai, shipped across India.",
  alternates: { canonical: "/quote" },
};

const PRICE = [
  { t: "Material", d: "The filament your model needs at your settings, weighed by the slicer." },
  { t: "Print time", d: "Hours on the printer, from the same slice." },
  { t: "Infill and finish", d: "Stronger infill and sanding or painting add time; you see each change in the price." },
  { t: "Quantity", d: "Repeats share the setup, so the price per piece drops." },
];
const CHECKS = ["Walls thick enough to print", "Overhangs and supports", "Size against the print bed", "Small text and fine detail", "How it will be used"];

export default function QuotePage() {
  return (
    <>
      <PageHero
        eyebrow="3D print quote"
        title="Upload a model. See the price."
        lead="Our slicer measures the filament and print time for your settings and prices it on the spot. We check every model before printing and confirm the final price with you."
        shape="printer"
        actions={<a href="#tool" className="btn btn-primary">Upload a model <Arrow /></a>}
      />

      <section id="tool" className="pb-[var(--rhythm)]" aria-label="Quote tool">
        <div className="wrap">
          <Suspense fallback={<div className="h-[900px]" />}>
            <Quote />
          </Suspense>
        </div>
      </section>

      <DotChapter id="pricing" shape="cube" side="left" eyebrow="How the price is made" title="Four things set the price." soft="Nothing hidden.">
        <ul className="grid">
          {PRICE.map((p) => (
            <li key={p.t} className="grid gap-1 border-t border-line py-4">
              <span className="text-[17px] font-medium text-ink">{p.t}</span>
              <span className="text-[15px] leading-relaxed text-muted">{p.d}</span>
            </li>
          ))}
        </ul>
      </DotChapter>

      <DotChapter id="checks" shape="checklist" side="right" eyebrow="Before we print" title="An engineer checks every model." lead="If something will fail on the printer, we tell you and suggest a fix before you pay.">
        <ul className="rows">
          {CHECKS.map((c) => <li key={c} className="py-3.5 text-[17px] text-ink">{c}</li>)}
        </ul>
      </DotChapter>

      <CtaBand title="Rather pick something ready-made?" soft="Browse the prints in the shop." action="Shop the prints" href="/shop" shape="bag" />
    </>
  );
}
