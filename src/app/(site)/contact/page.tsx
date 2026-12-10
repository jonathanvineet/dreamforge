import { Suspense } from "react";
import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { SITE, whatsappLink } from "@/content/site";
import { Eyebrow } from "@/components/site/ui";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Start a project",
  description: "Tell DreamForge what you want to build: software, AI, electronics, robotics, CAD or fabrication. Chennai, working across India.",
  alternates: { canonical: "/contact" },
};

const NEXT = [
  { t: "We read it", d: "An engineer from the right discipline reads your enquiry, not a sales script." },
  { t: "A short call", d: "We ask about users, constraints and what done looks like." },
  { t: "A scoped proposal", d: "Stages, deliverables, acceptance tests, timeline and price, in writing." },
];

export default function ContactPage() {
  return (
    <section className="relative overflow-hidden pb-[var(--rhythm)] pt-[calc(var(--rhythm)+40px)] md:pt-[calc(var(--rhythm)+64px)]">
      <div className="glow -left-40 -top-40 h-[520px] w-[720px] opacity-40" />
      <div className="wrap relative grid gap-16 lg:grid-cols-12">
        <div className="grid content-start gap-12 lg:col-span-7">
          <div className="enter grid gap-6">
            <Eyebrow>Start a project</Eyebrow>
            <h1 className="h1">Tell us what you want to build.</h1>
            <p className="lead">A few lines are enough. Plain language beats a spec: tell us the problem, who has it and what you use today.</p>
          </div>
          <Suspense fallback={<div className="h-[900px]" />}>
            <ContactForm />
          </Suspense>
        </div>

        <aside className="grid content-start gap-4 lg:sticky lg:top-28 lg:col-span-4 lg:col-start-9 lg:self-start">
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="card card--link flex items-center gap-4 p-6">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-[#25d366] text-white"><MessageCircle size={22} /></span>
            <span className="grid"><span className="font-medium text-ink">WhatsApp</span><span className="text-[14px] text-muted">The quickest way to reach us</span></span>
          </a>
          <a href={`mailto:${SITE.email}`} className="card card--link flex items-center gap-4 p-6">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-raised text-ember"><Mail size={20} /></span>
            <span className="grid min-w-0"><span className="font-medium text-ink">Email</span><span className="truncate text-[14px] text-muted">{SITE.email}</span></span>
          </a>
          <div className="card flex items-center gap-4 p-6">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-raised text-ember"><MapPin size={20} /></span>
            <span className="grid"><span className="font-medium text-ink">{SITE.city}</span><span className="text-[14px] text-muted">Remote work across India</span></span>
          </div>

          <div className="mt-6 grid gap-5 rounded-[22px] border border-line p-6">
            <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">What happens next</p>
            <ol className="grid gap-5">
              {NEXT.map((n, i) => (
                <li key={n.t} className="grid grid-cols-[32px_1fr] gap-3">
                  <span className="mono grid h-8 w-8 place-items-center rounded-full border border-line-strong text-[11px] text-ember">{i + 1}</span>
                  <span className="grid gap-1"><span className="text-ink">{n.t}</span><span className="text-[14px] leading-relaxed text-muted">{n.d}</span></span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </section>
  );
}
