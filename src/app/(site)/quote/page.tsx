import { Suspense } from "react";
import type { Metadata } from "next";
import { Eyebrow } from "@/components/site/ui";
import { Quote } from "./Quote";

export const metadata: Metadata = {
  title: "3D print quote: upload an STL for a price",
  description: "Upload an STL and get a sliced price for 3D printing in PLA, with print time and material. Printed and finished in Chennai, shipped across India.",
  alternates: { canonical: "/quote" },
};

export default function QuotePage() {
  return (
    <section className="pb-[var(--rhythm)] pt-[calc(var(--rhythm)+24px)] md:pt-[calc(var(--rhythm)+48px)]">
      <div className="wrap">
        <div className="enter mb-12 grid max-w-[860px] gap-6">
          <Eyebrow>3D print quote</Eyebrow>
          <h1 className="h1">Upload a model. See the price.</h1>
          <p className="lead">Our slicer measures the filament and print time for your settings and prices it on the spot. We check every model before printing and confirm the final price with you.</p>
        </div>
        <Suspense fallback={<div className="h-[900px]" />}>
          <Quote />
        </Suspense>
      </div>
    </section>
  );
}
