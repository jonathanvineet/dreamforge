import Link from "next/link";
import type { Metadata } from "next";
import { SERVICES } from "@/content/services";
import { AUDIENCES } from "@/content/site";
import { Arrow, CtaBand, DotChapter, PageHero } from "@/components/site/ui";
import type { ShapeKey } from "@/components/site/dotShapes";

export const metadata: Metadata = {
  title: "Services: software, AI, electronics, robotics, CAD and fabrication",
  description:
    "Six engineering disciplines under one roof in Chennai: custom software, AI and automation, electronics and IoT, robotics and drones, CAD and product design, 3D printing and fabrication.",
  alternates: { canonical: "/services" },
};

const CHAIN = ["Feasibility", "CAD", "Electronics", "Firmware", "Software", "Fabrication", "Testing", "Handover"];
/** Each discipline's shape, as the dots draw it on its chapter. */
const SHAPE: Record<string, ShapeKey> = {
  software: "browser", "ai-automation": "network", "electronics-iot": "chip",
  "robotics-drones": "drone", "cad-product-design": "cube", fabrication: "printer",
};

const EXAMPLES = [
  "A connected environmental monitor",
  "An equipment dashboard fed by sensors",
  "An automated irrigation system",
  "A research robot and its simulation",
  "An electronic product prototype",
  "An interactive architectural model",
];

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="Six disciplines."
        soft="One engineering team."
        lead="Software, AI, electronics, robotics, CAD and fabrication, in one workshop in Chennai. Hire one discipline, or let them work together on a product that needs all of them."
        shape="gears"
        actions={
          <>
            <Link href="/contact" className="btn btn-primary">Start a project <Arrow /></Link>
            <Link href="/quote" className="btn btn-ghost">Get a 3D print quote</Link>
          </>
        }
      />

      {/* one chapter a discipline; the dots cross the page from one to the next */}
      {SERVICES.map((s, i) => (
        <DotChapter key={s.slug} id={s.slug} shape={SHAPE[s.slug] ?? "gears"} side={i % 2 ? "left" : "right"} eyebrow={`${s.index} / 06`} title={s.name} lead={s.short}>
          <ul className="rows">
            {s.groups.slice(0, 3).map((g) => (
              <li key={g.title} className="grid gap-1 py-4">
                <span className="text-[17px] text-ink">{g.title}</span>
                <span className="text-[14px] leading-relaxed text-muted">{g.items.slice(0, 3).join(" · ")}</span>
              </li>
            ))}
          </ul>
          <Link href={`/services/${s.slug}`} className="btn btn-ghost w-fit">Explore {s.name.toLowerCase()} <Arrow /></Link>
        </DotChapter>
      ))}

      <DotChapter id="together" shape="bulb" side="right" eyebrow="Integrated product development" title="From your first sketch to a tested product." lead="For inventors, startups and teams whose product needs more than one discipline. One team carries it through every stage, so nothing is lost between suppliers.">
        <ol className="flex flex-wrap items-center gap-2" aria-label="Stages of an integrated project">
          {CHAIN.map((c, i) => (
            <li key={c} className="flex items-center gap-2">
              <span className="chip"><span className="mono mr-1.5 text-[11px] text-ember">{String(i + 1).padStart(2, "0")}</span>{c}</span>
              {i < CHAIN.length - 1 && <span className="h-px w-3 bg-line-strong" aria-hidden="true" />}
            </li>
          ))}
        </ol>
        <div className="grid gap-4">
          <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">Projects this suits</p>
          <ul className="flex flex-wrap gap-2">{EXAMPLES.map((e) => <li key={e} className="chip">{e}</li>)}</ul>
        </div>
        <Link href="/contact?service=integrated" className="btn btn-primary w-fit">Start a product project <Arrow /></Link>
      </DotChapter>

      <DotChapter id="who" shape="globe" side="left" eyebrow="Who we work with" title="Businesses, labs, schools and makers.">
        <ul className="grid grid-cols-2 gap-x-8">
          {AUDIENCES.map((a, i) => (
            <li key={a} className="flex items-baseline gap-4 border-t border-line py-3.5 text-[16px] text-ink">
              <span className="mono text-[11px] text-faint">{String(i + 1).padStart(2, "0")}</span>{a}
            </li>
          ))}
        </ul>
      </DotChapter>

      <CtaBand />
    </>
  );
}
