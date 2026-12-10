import Link from "next/link";
import type { Metadata } from "next";
import { LIFECYCLE, SITE, VALUES } from "@/content/site";
import { Arrow, CtaBand, DotChapter, PageHero } from "@/components/site/ui";

export const metadata: Metadata = {
  title: "About DreamForge",
  description:
    "A multidisciplinary engineering team in Chennai: software, AI, electronics, robotics, CAD and fabrication, with a defined scope, tests and a full handover on every project.",
  alternates: { canonical: "/about" },
};

const LIMITS = [
  "Security testing lowers risk. No one can promise software with no vulnerabilities, and we will not.",
  "A proof of concept, a prototype, a pilot and a production system are different deliverables. Your proposal names which one you are buying.",
  "Regulated, safety-critical and certified work needs further validation or an independent assessor, scoped separately.",
  "Maintenance is a defined service with stated hours, not an open-ended promise.",
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About DreamForge"
        title="Engineered past the demo."
        soft="Through to handover."
        lead="DreamForge is a Chennai team of software developers, electronics and robotics engineers, CAD designers and fabricators. We take an idea from the first conversation through design, build, testing and handover, and stay on for support."
        shape="globe"
        actions={<Link href="/contact" className="btn btn-primary">Start a project <Arrow /></Link>}
      />

      {/* the workshop, in its own band */}
      <section className="pb-[var(--rhythm)]" aria-label="The workshop">
        <div className="wrap grid gap-4 md:grid-cols-12">
          <div className="frame ticks aspect-[16/10] md:col-span-8 md:aspect-auto md:h-[520px]">
            <img src="/assets/img/photo-f18911269.jpg" srcSet="/assets/img/photo-f18911269-500.jpg 500w, /assets/img/photo-f18911269-960.jpg 960w, /assets/img/photo-f18911269.jpg 1280w" sizes="(min-width: 820px) 64vw, 100vw" alt="Sparks flying from an angle grinder cutting steel" style={{ objectPosition: "50% 45%" }} loading="lazy" decoding="async" data-source="stand-in" />
          </div>
          <div className="frame aspect-[16/10] md:col-span-4 md:aspect-auto md:h-[520px]">
            <img src="/assets/img/own-keysholder.jpg" srcSet="/assets/img/own-keysholder-700.jpg 700w, /assets/img/own-keysholder.jpg 1400w" sizes="(min-width: 820px) 32vw, 100vw" alt="A key holder designed and printed in the DreamForge workshop" loading="lazy" decoding="async" data-source="own" />
          </div>
        </div>
      </section>

      <DotChapter id="values" shape="bulb" side="right" eyebrow="How we work" title="Six rules for every project." soft="Whatever the discipline.">
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {VALUES.map((v, i) => (
            <li key={v.title} className="grid content-start gap-2 border-t border-line py-5">
              <span className="flex items-baseline gap-3"><span className="mono text-[12px] text-ember">{String(i + 1).padStart(2, "0")}</span><span className="text-[17px] font-medium text-ink">{v.title}</span></span>
              <span className="text-[14px] leading-relaxed text-muted">{v.text}</span>
            </li>
          ))}
        </ul>
      </DotChapter>

      <DotChapter id="lifecycle" shape="gears" side="left" eyebrow="The lifecycle" title="Ten stages, each with something you can check." lead="Small projects move through them in days, large ones in months. What you receive at each stage is written into the proposal.">
        <ol className="grid">
          {LIFECYCLE.map((l, i) => (
            <li key={l.stage} className="grid grid-cols-[40px_1fr] gap-3 border-t border-line py-3.5">
              <span className="mono pt-0.5 text-[12px] text-ember">{String(i + 1).padStart(2, "0")}</span>
              <span className="grid gap-0.5">
                <span className="text-[16px] font-medium text-ink">{l.stage}</span>
                <span className="text-[14px] text-muted">{l.what}. <span className="text-ink/80">You receive: {l.evidence.toLowerCase()}.</span></span>
              </span>
            </li>
          ))}
        </ol>
      </DotChapter>

      <DotChapter id="limits" shape="shield" side="right" eyebrow="Straight answers" title="What we will and won't promise.">
        <ul className="rows">
          {LIMITS.map((l) => <li key={l} className="py-4 text-[16px] leading-relaxed text-ink">{l}</li>)}
        </ul>
      </DotChapter>

      <DotChapter id="where" shape="pin" side="left" eyebrow="Where we are" title={`Based in ${SITE.city.split(",")[0]}.`} soft="Working across India." lead="Software, design and consulting work runs remotely. Hardware, installations and pickups depend on location, and we say so before you commit.">
        <Link href="/services" className="btn btn-ghost w-fit">See the six services <Arrow /></Link>
      </DotChapter>

      <CtaBand />
    </>
  );
}
