import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check } from "lucide-react";
import { SERVICES, serviceBySlug } from "@/content/services";
import { Arrow, CtaBand, DotChapter, Faq, PageHero, SectionHead } from "@/components/site/ui";
import type { ShapeKey } from "@/components/site/dotShapes";
import { ServiceVisual } from "@/components/site/visuals";
import { ServiceThumb } from "@/components/site/ServiceThumb";

type Props = { params: Promise<{ slug: string }> };

/** The shapes the dots take down each service page: hero, what we build, how it runs, what you get. */
const DOTS: Record<string, [ShapeKey, ShapeKey, ShapeKey, ShapeKey]> = {
  software: ["browser", "bars", "checklist", "shield"],
  "ai-automation": ["network", "chat", "bulb", "checklist"],
  "electronics-iot": ["chip", "wave", "pin", "shield"],
  "robotics-drones": ["drone", "arm", "gears", "checklist"],
  "cad-product-design": ["cube", "caliper", "gears", "printer"],
  fabrication: ["printer", "cube", "bag", "checklist"],
};

export const dynamicParams = false;
export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = serviceBySlug((await params).slug);
  if (!s) return {};
  return {
    title: s.metaTitle,
    description: s.metaDescription,
    alternates: { canonical: `/services/${s.slug}` },
    openGraph: { title: `${s.metaTitle} · DreamForge`, description: s.metaDescription },
  };
}

export default async function ServicePage({ params }: Props) {
  const s = serviceBySlug((await params).slug);
  if (!s) notFound();
  const isFab = s.slug === "fabrication";
  const primary = isFab ? { href: "/quote", label: "Upload a model" } : { href: `/contact?service=${s.slug}`, label: s.cta };
  const secondary = isFab ? { href: "/contact?service=fabrication", label: "Request a bulk quote" } : { href: "#how", label: "How a project runs" };

  const dots = DOTS[s.slug] ?? ["gears", "bulb", "checklist", "shield"];

  return (
    <>
      <PageHero
        eyebrow={`Services / ${s.index} ${s.name}`}
        title={s.title}
        lead={s.promise}
        shape={dots[0]}
        actions={
          <>
            <Link href={primary.href} className="btn btn-primary">{primary.label} <Arrow /></Link>
            <Link href={secondary.href} className="btn btn-ghost">{secondary.label}</Link>
          </>
        }
      />

      {/* the three facts, as a spec strip */}
      <div className="wrap -mt-[calc(var(--rhythm)/2)]">
        <dl className="grid overflow-hidden rounded-[22px] border border-line sm:grid-cols-3">
          {s.facts.map((f, i) => (
            <div key={f.label} className={`grid gap-2 bg-surface/60 p-6 ${i ? "border-t border-line sm:border-l sm:border-t-0" : ""}`}>
              <dt className="mono text-[11px] uppercase tracking-[0.08em] text-faint">{f.label}</dt>
              <dd className="text-[17px] text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <DotChapter id="build" shape={dots[1]} side="right" eyebrow="Capabilities" title="What we build." soft={`${s.groups.length} areas, one team.`}>
        <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
          {s.groups.map((g, gi) => (
            <div key={g.title} className="grid content-start gap-4">
              <p className="flex items-baseline gap-3">
                <span className="mono text-[12px] text-ember">{String(gi + 1).padStart(2, "0")}</span>
                <span className="h3">{g.title}</span>
              </p>
              <ul className="rows">
                {g.items.map((it) => <li key={it} className="py-2.5 text-[15px] leading-snug text-muted">{it}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </DotChapter>

      {/* the work itself, in its own band so nothing sits on it */}
      <section className="pb-[var(--rhythm)]" aria-label={`${s.name} in practice`}>
        <div className="wrap grid lg:grid-cols-12">
          <div className="lg:col-span-10 lg:col-start-2"><ServiceVisual service={s} /></div>
        </div>
      </section>

      <DotChapter id="how" shape={dots[2]} side="left" eyebrow="Process" title="How a project runs." soft="Four stages, each signed off.">
        <ol className="grid gap-0">
          {s.process.map((p, i) => (
            <li key={p.title} className="grid grid-cols-[48px_1fr] gap-4 border-t border-line py-5">
              <span className="mono grid h-10 w-10 place-items-center rounded-full border border-line-strong text-[13px] text-ember">{String(i + 1).padStart(2, "0")}</span>
              <span className="grid gap-1.5">
                <span className="h3">{p.title}</span>
                <span className="text-[15px] leading-relaxed text-muted">{p.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </DotChapter>

      <DotChapter id="handover" shape={dots[3]} side="right" eyebrow="Handover" title="What you get at the end.">
        <ul className="rows">
          {s.deliverables.map((d) => (
            <li key={d} className="flex items-start gap-4 py-4 text-[17px] text-ink">
              <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ember-soft text-ember"><Check size={14} strokeWidth={2.2} /></span>
              {d}
            </li>
          ))}
        </ul>
        <div className="grid gap-4">
          <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">Tools we use</p>
          <ul className="flex flex-wrap gap-2">{s.tools.map((t) => <li key={t} className="chip chip-mono">{t}</li>)}</ul>
        </div>
        <div className="rounded-[22px] border border-dashed border-line-strong p-6">
          <p className="mono mb-3 text-[11px] uppercase tracking-[0.08em] text-ember">Scope note</p>
          <p className="text-[15px] leading-relaxed text-muted">{s.boundary}</p>
        </div>
      </DotChapter>
      <section className="section" aria-labelledby="faq">
        <div className="wrap grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4" id="faq"><SectionHead eyebrow="Questions" title={`${s.name} questions.`} /></div>
          <div className="lg:col-span-7 lg:col-start-6"><Faq items={s.faqs} /></div>
        </div>
      </section>

      <section className="section" aria-labelledby="paired">
        <div className="wrap grid gap-12">
          <div id="paired"><SectionHead eyebrow="Often paired with" title="Most projects use two or three disciplines." /></div>
          <div className="grid gap-4 md:grid-cols-2">
            {s.related.map((slug) => {
              const r = serviceBySlug(slug)!;
              return (
                <Link key={slug} href={`/services/${slug}`} className="card group grid grid-cols-[1fr_auto] items-center gap-6 overflow-hidden p-3 pr-7 sm:grid-cols-[180px_1fr_auto]">
                  <div className="col-span-2 h-[160px] overflow-hidden rounded-[16px] sm:col-span-1 sm:h-[132px]"><ServiceThumb service={r} /></div>
                  <span className="grid gap-1.5 pl-3 sm:pl-0">
                    <span className="mono text-[12px] text-ember">{r.index}</span>
                    <span className="h3">{r.name}</span>
                    <span className="text-[15px] text-muted">{r.short}</span>
                  </span>
                  <span className="grid h-11 w-11 place-items-center rounded-full border border-line-strong text-muted transition-colors group-hover:border-ember group-hover:text-ember"><Arrow /></span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <CtaBand title={isFab ? "Have a model ready?" : "Tell us what you are building."} soft={isFab ? "Upload it for an instant estimate." : "Send a few lines. We reply with questions, then a scoped proposal."} action={primary.label} href={primary.href} />
    </>
  );
}
