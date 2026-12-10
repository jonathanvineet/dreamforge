import Link from "next/link";
import type { ReactNode } from "react";
import { whatsappLink } from "@/content/site";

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
          <summary className="flex items-start justify-between gap-6 py-6 text-[19px] font-medium leading-snug text-ink transition-colors hover:text-white">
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
export function CtaBand({ title = "Tell us what you are building.", soft = "Send a few lines. We reply with questions, then a scoped proposal.", action = "Start a project", href = "/contact" }: { title?: string; soft?: string; action?: string; href?: string }) {
  return (
    <section className="section overflow-hidden" aria-labelledby="cta-title">
      <div className="glow left-1/2 top-[55%] h-[420px] w-[900px] -translate-x-1/2 -translate-y-1/2 opacity-70" />
      <div className="wrap relative grid gap-10 lg:grid-cols-12 lg:items-end">
        <h2 id="cta-title" className="display lg:col-span-8">
          {title} <span className="soft">{soft}</span>
        </h2>
        <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
          <Link href={href} className="btn btn-primary">
            {action} <Arrow />
          </Link>
          <a href={whatsappLink()} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">
            Message on WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}

/** Page hero used by the inner pages: eyebrow, h1, lead, actions; an optional visual on the right. */
export function PageHero({ eyebrow, title, soft, lead, actions, aside }: { eyebrow: string; title: string; soft?: string; lead?: string; actions?: ReactNode; aside?: ReactNode }) {
  const top = "relative overflow-hidden pb-[var(--rhythm)] pt-[calc(var(--rhythm)+40px)] md:pt-[calc(var(--rhythm)+64px)]";
  if (!aside) {
    // the statement hero: the headline wide on the left, the lead and actions under it on the right
    return (
      <section className={top}>
        <div className="glow -left-40 -top-40 h-[520px] w-[720px] opacity-40" />
        <div className="wrap relative grid gap-10 lg:grid-cols-12 lg:gap-y-14">
          <div className="enter grid gap-7 lg:col-span-10">
            <Eyebrow>{eyebrow}</Eyebrow>
            <h1 className="display max-w-[15ch]">
              {title} {soft && <span className="soft">{soft}</span>}
            </h1>
          </div>
          <div className="enter grid content-start gap-7 lg:col-span-5 lg:col-start-8 [&>*]:[animation-delay:.25s]">
            {lead && <p className="lead">{lead}</p>}
            {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className={top}>
      <div className="glow -left-40 -top-40 h-[520px] w-[720px] opacity-40" />
      <div className="wrap relative grid gap-12 lg:grid-cols-12 lg:items-center">
        <div className="enter grid gap-7 lg:col-span-6">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="h1">
            {title} {soft && <span className="soft">{soft}</span>}
          </h1>
          {lead && <p className="lead">{lead}</p>}
          {actions && <div className="flex flex-wrap gap-3 pt-1">{actions}</div>}
        </div>
        <div className="enter lg:col-span-6 [&>*]:[animation-delay:.2s]">{aside}</div>
      </div>
    </section>
  );
}
