import Link from "next/link";
import type { Metadata } from "next";
import { LIFECYCLE, SITE, VALUES } from "@/content/site";
import { Arrow, CtaBand, PageHero, SectionHead } from "@/components/site/ui";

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
        actions={<Link href="/contact" className="btn btn-primary">Start a project <Arrow /></Link>}
      />

      {/* a photograph band: the workshop's subject */}
      <div className="wrap">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="frame ticks aspect-[16/10] md:col-span-8 md:aspect-auto md:h-[520px]">
            <img src="/assets/img/photo-f18911269.jpg" srcSet="/assets/img/photo-f18911269-500.jpg 500w, /assets/img/photo-f18911269-960.jpg 960w, /assets/img/photo-f18911269.jpg 1280w" sizes="(min-width: 820px) 64vw, 100vw" alt="Sparks flying from an angle grinder cutting steel" style={{ objectPosition: "50% 45%" }} decoding="async" data-source="stand-in" />
          </div>
          <div className="frame aspect-[16/10] md:col-span-4 md:aspect-auto md:h-[520px]">
            <img src="/assets/img/own-keysholder.jpg" srcSet="/assets/img/own-keysholder-700.jpg 700w, /assets/img/own-keysholder.jpg 1400w" sizes="(min-width: 820px) 32vw, 100vw" alt="A key holder designed and printed in the DreamForge workshop" loading="lazy" decoding="async" data-source="own" />
          </div>
        </div>
      </div>

      <section className="section" aria-labelledby="values">
        <div className="wrap grid gap-14">
          <div id="values"><SectionHead eyebrow="How we work" title="Six rules for every project." soft="Whatever the discipline." /></div>
          <ul className="grid gap-px overflow-hidden rounded-[22px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {VALUES.map((v, i) => (
              <li key={v.title} className="grid content-start gap-3 bg-ground p-8">
                <span className="mono text-[12px] text-ember">{String(i + 1).padStart(2, "0")}</span>
                <p className="h3">{v.title}</p>
                <p className="text-[15px] leading-relaxed text-muted">{v.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="lifecycle">
        <div className="wrap grid gap-14">
          <div id="lifecycle"><SectionHead eyebrow="The lifecycle" title="Ten stages, each with something you can check." lead="Small projects move through them in days, large ones in months. What you receive at each stage is written into the proposal." /></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="mono text-[11px] uppercase tracking-[0.08em] text-faint">
                  <th scope="col" className="w-[64px] py-4 font-normal">No.</th>
                  <th scope="col" className="py-4 font-normal">Stage</th>
                  <th scope="col" className="py-4 font-normal">What happens</th>
                  <th scope="col" className="py-4 font-normal">What you receive</th>
                </tr>
              </thead>
              <tbody>
                {LIFECYCLE.map((l, i) => (
                  <tr key={l.stage} className="border-t border-line transition-colors hover:bg-white/[0.02]">
                    <td className="mono py-5 text-[12px] text-ember">{String(i + 1).padStart(2, "0")}</td>
                    <th scope="row" className="py-5 pr-6 text-[17px] font-medium text-ink">{l.stage}</th>
                    <td className="py-5 pr-6 text-[15px] text-muted">{l.what}</td>
                    <td className="py-5 text-[15px] text-ink">{l.evidence}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="limits">
        <div className="wrap grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5" id="limits"><SectionHead eyebrow="Straight answers" title="What we will and won't promise." /></div>
          <ul className="rows lg:col-span-6 lg:col-start-7">
            {LIMITS.map((l) => <li key={l} className="py-5 text-[17px] leading-relaxed text-ink">{l}</li>)}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="where">
        <div className="wrap grid gap-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7" id="where">
            <SectionHead eyebrow="Where we are" title={`Based in ${SITE.city.split(",")[0]}.`} soft="Working across India." lead="Software, design and consulting work runs remotely. Hardware, installations and pickups depend on location, and we say so before you commit." />
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-4 lg:col-start-9 lg:justify-end">
            <Link href="/services" className="btn btn-ghost">See the six services</Link>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
