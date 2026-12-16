import Link from "next/link";
import type { ReactNode } from "react";
import { whatsappLink } from "@/content/site";
import type { ShapeKey } from "./dotShapes";

/** The DreamForge mark from the launch reel (public/brand/df-mark.png), drawn in the current text colour. */
export function Mark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-block shrink-0 bg-current ${className}`}
      style={{ width: size * 1.45, height: size, WebkitMask: "url(/brand/df-mark.png) center / contain no-repeat", mask: "url(/brand/df-mark.png) center / contain no-repeat" }} />
  );
}

export function Arrow({ className = "arrow" }: { className?: string }) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1.5 7h10M7.5 3l4 4-4 4" />
    </svg>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="eyebrow">{children}</p>;
}

/** A section's heading block: eyebrow, h2 (a grey second sentence allowed) and an optional lead. */
export function SectionHead({ eyebrow, title, soft, lead, className = "" }: { eyebrow?: string; title: string; soft?: string; lead?: string; className?: string }) {
  return (
    <div className={`grid gap-5 ${className}`}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="h2 max-w-[22ch]">
        {title} {soft && <span className="soft">{soft}</span>}
      </h2>
      {lead && <p className="lead">{lead}</p>}
    </div>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="rows">
      {items.map((f) => (
        <details key={f.q} className="faq group">
          <summary className="flex items-start justify-between gap-6 py-6 text-[19px] font-medium leading-snug text-ink transition-colors hover:text-ember">
            {f.q}
            <span className="plus mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line-strong text-muted" aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M6 1v10M1 6h10" /></svg>
            </span>
          </summary>
          <p className="body -mt-1 pb-7 pr-12">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

/** The closing band on every page: one statement, the main action, WhatsApp beside it. */
export function CtaBand({ title = "Tell us what you are building.", soft = "Send a few lines. We reply with questions, then a scoped proposal.", action = "Start a project", href = "/contact", shape = "chat" }: { title?: string; soft?: string; action?: string; href?: string; shape?: ShapeKey }) {
  return (
    <section className="section border-t border-line" aria-labelledby="cta-title">
      <div className="wrap grid items-center gap-12 lg:grid-cols-12">
        <div className="grid gap-8 lg:col-span-7">
          <h2 id="cta-title" className="h1">
            {title} <span className="soft">{soft}</span>
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link href={href} className="btn btn-primary">{action} <Arrow /></Link>
            <a href={whatsappLink()} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">Message on WhatsApp</a>
          </div>
        </div>
        <DotStage shape={shape} className="h-[clamp(220px,30vh,300px)] lg:col-span-5 lg:h-[min(50vh,440px)]" />
      </div>
    </section>
  );
}

/**
 * An empty place on the page that belongs to the dots: the DotField forms `shape` here and keeps it pinned while
 * the page scrolls. The thin corner marks frame it like the landing's scene.
 */
export function DotStage({ shape, className = "" }: { shape: ShapeKey; className?: string }) {
  return (
    <div data-dot-stage={shape} aria-hidden="true" className={`relative ${className}`}>
      <span className="hud-c tl" /><span className="hud-c tr" /><span className="hud-c bl" /><span className="hud-c br" />
    </div>
  );
}

/**
 * A chapter of an inner page: words on one side, a dot stage on the other. Chapters alternate sides as they go
 * down, so the dots cross the page between them.
 */
export function DotChapter({ id, shape, side = "right", eyebrow, title, soft, lead, children, stageClass = "" }: {
  id?: string; shape: ShapeKey; side?: "left" | "right"; eyebrow?: string; title: string; soft?: string; lead?: string; children?: ReactNode; stageClass?: string;
}) {
  const stageRight = side === "right";
  return (
    <section id={id} className="section" aria-labelledby={id ? `${id}-title` : undefined}>
      <div className="wrap grid items-center gap-12 lg:grid-cols-12">
        <div className={`grid content-start gap-8 lg:col-span-6 ${stageRight ? "lg:col-start-1" : "lg:col-start-7 lg:row-start-1"}`}>
          <div className="grid gap-5">
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            <h2 id={id ? `${id}-title` : undefined} className="h2">
              {title} {soft && <span className="soft">{soft}</span>}
            </h2>
            {lead && <p className="lead">{lead}</p>}
          </div>
          {children}
        </div>
        <DotStage shape={shape} className={`h-[clamp(240px,36vh,340px)] lg:col-span-5 lg:h-[min(58vh,520px)] ${stageRight ? "lg:col-start-8" : "lg:col-start-1 lg:row-start-1"} ${stageClass}`} />
      </div>
    </section>
  );
}

/**
 * Page hero used by the inner pages. The headline, lead and actions on the left; on the right a dot stage with the
 * page's first shape. A page's own picture (`aside`) gets a band of its own under the hero, so the dots never sit
 * on a photo.
 */
export function PageHero({ eyebrow, title, soft, lead, actions, aside, shape = "gears", className = "" }: { eyebrow: string; title: string; soft?: string; lead?: string; actions?: ReactNode; aside?: ReactNode; shape?: ShapeKey; className?: string }) {
  return (
    <>
      <section className={`relative pb-[var(--rhythm)] pt-[calc(var(--rhythm)+40px)] md:pt-[calc(var(--rhythm)+56px)] ${className}`}>
        <div className="wrap relative grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="enter grid gap-7 lg:col-span-7">
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className="h1 max-w-[16ch]">
              {title} {soft && <span className="soft">{soft}</span>}
            </h1>
            {lead && <p className="lead">{lead}</p>}
            {actions && <div className="flex flex-wrap gap-3 pt-1">{actions}</div>}
          </div>
          <DotStage shape={shape} className="h-[clamp(240px,34vh,320px)] lg:col-span-5 lg:h-[min(56vh,520px)]" />
        </div>
      </section>
      {aside && (
        <section className="pb-[var(--rhythm)]" aria-label="In practice">
          <div className="wrap grid lg:grid-cols-12">
            <div className="lg:col-span-10 lg:col-start-2">{aside}</div>
          </div>
        </section>
      )}
    </>
  );
}
