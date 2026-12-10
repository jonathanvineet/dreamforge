import Link from "next/link";
import type { Metadata } from "next";
import { SERVICES } from "@/content/services";
import { AUDIENCES } from "@/content/site";
import { Arrow, CtaBand, PageHero, SectionHead } from "@/components/site/ui";
import { ServiceThumb } from "@/components/site/ServiceThumb";

export const metadata: Metadata = {
  title: "Services: software, AI, electronics, robotics, CAD and fabrication",
  description:
    "Six engineering disciplines under one roof in Chennai: custom software, AI and automation, electronics and IoT, robotics and drones, CAD and product design, 3D printing and fabrication.",
  alternates: { canonical: "/services" },
};

const CHAIN = ["Feasibility", "CAD", "Electronics", "Firmware", "Software", "Fabrication", "Testing", "Handover"];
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
        actions={
          <>
            <Link href="/contact" className="btn btn-primary">Start a project <Arrow /></Link>
            <Link href="/quote" className="btn btn-ghost">Get a 3D print quote</Link>
          </>
        }
      />

      {/* the index: one row a discipline */}
      <section className="section section--flush-top" aria-label="All services">
        <div className="wrap">
          <ul className="rows">
            {SERVICES.map((s) => (
              <li key={s.slug}>
                <Link href={`/services/${s.slug}`} className="group grid items-center gap-x-8 gap-y-4 py-7 transition-colors sm:grid-cols-[56px_1fr_auto] lg:grid-cols-[72px_minmax(0,1.1fr)_minmax(0,1fr)_200px_56px] lg:py-8">
                  <span className="mono text-[13px] text-ember">{s.index}</span>
                  <span className="text-[clamp(28px,3.2vw,46px)] font-medium leading-[1.05] tracking-[-0.025em] text-ink transition-transform duration-500 ease-out group-hover:translate-x-1.5">{s.name}</span>
                  <span className="text-[16px] leading-snug text-muted max-lg:hidden">{s.short}</span>
                  <span className="frame aspect-[16/10] w-full rounded-[14px] max-lg:hidden"><ServiceThumb service={s} /></span>
                  <span className="grid h-12 w-12 place-items-center justify-self-end rounded-full border border-line-strong text-muted transition-all duration-300 group-hover:border-ember group-hover:bg-ember group-hover:text-ember-ink max-sm:hidden"><Arrow /></span>
                  <span className="text-[15px] leading-snug text-muted sm:col-start-2 lg:hidden">{s.short}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section" aria-labelledby="together">
        <div className="wrap grid gap-14 lg:grid-cols-12">
          <div className="grid content-start gap-8 lg:col-span-5">
            <div id="together"><SectionHead eyebrow="Integrated product development" title="From your first sketch to a tested product." lead="For inventors, startups and teams whose product needs more than one discipline. One team carries it through every stage, so nothing is lost between suppliers." /></div>
            <Link href="/contact?service=integrated" className="btn btn-primary w-fit">Start a product project <Arrow /></Link>
          </div>
          <div className="grid content-start gap-8 lg:col-span-6 lg:col-start-7">
            <ol className="card grid gap-0 p-3" aria-label="Stages of an integrated project">
              {CHAIN.map((c, i) => (
                <li key={c} className="relative flex items-center gap-5 rounded-[16px] px-4 py-3.5">
                  {i < CHAIN.length - 1 && <span className="absolute left-[35px] top-[42px] h-[calc(100%-26px)] w-px bg-gradient-to-b from-ember/60 to-line" aria-hidden="true" />}
                  <span className="mono relative z-[1] grid h-9 w-9 place-items-center rounded-full border border-line-strong bg-ground text-[12px] text-ember">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[17px] text-ink">{c}</span>
                </li>
              ))}
            </ol>
            <div className="grid gap-4">
              <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">Projects this suits</p>
              <ul className="flex flex-wrap gap-2">{EXAMPLES.map((e) => <li key={e} className="chip">{e}</li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="who">
        <div className="wrap grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5" id="who"><SectionHead eyebrow="Who we work with" title="Businesses, labs, schools and makers." /></div>
          <ul className="grid grid-cols-2 gap-x-8 lg:col-span-6 lg:col-start-7">
            {AUDIENCES.map((a, i) => (
              <li key={a} className="flex items-baseline gap-4 border-t border-line py-4 text-[17px] text-ink">
                <span className="mono text-[11px] text-faint">{String(i + 1).padStart(2, "0")}</span>{a}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
