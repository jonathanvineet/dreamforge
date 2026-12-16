import { Suspense } from "react";
import type { Metadata } from "next";
import { Arrow, CtaBand, DotChapter, PageHero } from "@/components/site/ui";
import { Quote } from "./Quote";

export const metadata: Metadata = {
  title: "3D print quote: upload an STL for a price",
  description: "Preview an STL or 3MF, estimate the cost of printing an STL in PLA, or request a custom design. Printed in Chennai and shipped across India.",
  alternates: { canonical: "/quote" },
};

const PRICE = [
  { t: "Material", d: "The estimated filament needed for your model and print settings." },
  { t: "Print time", d: "The estimated time your model spends on the printer." },
  { t: "Infill and finish", d: "Denser infill uses more material. Sanding and priming add finishing costs." },
  { t: "Quantity", d: "The number of copies you need and the cost to ship them." },
];
const CHECKS = ["Walls thick enough to print", "Overhangs and supports", "Size against the print bed", "Small text and fine detail", "How it will be used"];

export default function QuotePage() {
  return (
    <div className="quote-page">
      <PageHero
        eyebrow="3D print quote"
        title="Upload a model. See the price."
        lead="Our slicer measures the filament and print time for your settings and prices it on the spot. We check every model before printing and confirm the final price with you."
        shape="printer"
        actions={<a href="#tool" className="btn btn-primary">Upload a model <Arrow /></a>}
      />

      <section id="tool" className="pb-[var(--rhythm)]" aria-label="Quote tool">
        <div className="wrap">
          <Suspense fallback={<div className="min-h-[420px]" />}>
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
    </div>
  );
}
