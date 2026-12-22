import { Suspense } from "react";
import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle } from "lucide-react";
import { SITE, whatsappLink } from "@/content/site";
import { Arrow, DotChapter, PageHero } from "@/components/site/ui";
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
    <>
      <PageHero
        eyebrow="Start a project"
        title="Tell us what you want to build."
        lead="A few lines are enough. Plain language beats a spec: tell us the problem, who has it and what you use today."
        shape="chat"
        actions={
          <>
            <a href="#brief" className="btn btn-primary">Write the brief <Arrow /></a>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Message us on WhatsApp</a>
          </>
        }
      />

      <section id="brief" className="bg-ground pb-[var(--rhythm)]" aria-label="Project brief">
        <div className="wrap grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-7">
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
          </aside>
        </div>
      </section>

      <DotChapter id="next" shape="checklist" side="left" eyebrow="What happens next" title="Three steps, then a proposal in writing.">
        <ol className="grid">
          {NEXT.map((n, i) => (
            <li key={n.t} className="grid grid-cols-[48px_1fr] gap-4 border-t border-line py-5">
              <span className="mono grid h-10 w-10 place-items-center rounded-full border border-line-strong text-[13px] text-ember">{i + 1}</span>
              <span className="grid gap-1"><span className="h3">{n.t}</span><span className="text-[15px] leading-relaxed text-muted">{n.d}</span></span>
            </li>
          ))}
        </ol>
      </DotChapter>

      <DotChapter id="where" shape="pin" side="right" eyebrow="Where we are" title={`${SITE.city.split(",")[0]}, working across India.`} lead="Software, design and consulting run remotely. Hardware, installations and pickups depend on where you are, and we tell you before you commit.">
        <p className="flex items-center gap-3 text-[16px] text-ink"><MapPin size={18} className="text-ember" /> {SITE.city}</p>
      </DotChapter>
    </>
  );
}
