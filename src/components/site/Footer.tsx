import Link from "next/link";
import { SERVICES } from "@/content/services";
import { SITE, whatsappLink } from "@/content/site";
import { Mark } from "./ui";

const COMPANY = [
  { href: "/about", label: "About" },
  { href: "/services", label: "All services" },
  { href: "/contact", label: "Start a project" },
  { href: "/shop", label: "Shop" },
  { href: "/quote", label: "3D print quote" },
  { href: "/feedback", label: "Give feedback" },
];

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-line pt-20">
      <div className="wrap grid gap-14 lg:grid-cols-12">
        <div className="grid content-start gap-5 lg:col-span-4">
          <Link href="/" className="flex w-fit items-center gap-3" aria-label="DreamForge home">
            <Mark size={34} />
            <span className="text-[20px] font-semibold tracking-[-0.03em]">DreamForge</span>
          </Link>
          <p className="body max-w-[34ch]">{SITE.line}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <a className="chip transition-colors hover:border-ember" href={whatsappLink()} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a className="chip transition-colors hover:border-ember" href={`mailto:${SITE.email}`}>Email us</a>
            {SITE.social.map((s) => (
              <a key={s.href} className="chip transition-colors hover:border-ember" href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a>
            ))}
          </div>
        </div>

        <nav aria-label="Services" className="lg:col-span-3 lg:col-start-6">
          <p className="eyebrow mb-5">Services</p>
          <ul className="grid gap-3">
            {SERVICES.map((s) => (
              <li key={s.slug}><Link className="link text-[15px] text-muted hover:text-ink" href={`/services/${s.slug}`}>{s.name}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Company" className="lg:col-span-2">
          <p className="eyebrow mb-5">Company</p>
          <ul className="grid gap-3">
            {COMPANY.map((l) => (
              <li key={l.href}><Link className="link text-[15px] text-muted hover:text-ink" href={l.href}>{l.label}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="lg:col-span-2">
          <p className="eyebrow mb-5">Workshop</p>
          <p className="text-[15px] leading-relaxed text-muted">{SITE.city}<br />Remote work across India</p>
          <a className="link mt-3 inline-block break-all text-[15px] text-muted hover:text-ink" href={`mailto:${SITE.email}`}>{SITE.email}</a>
        </div>
      </div>

      {/* the name, set large across the wrap */}
      <div className="wrap mt-20 select-none" aria-hidden="true">
        <p className="bg-gradient-to-b from-steel to-transparent bg-clip-text text-center font-semibold leading-[0.8] tracking-[-0.06em] text-transparent [font-size:clamp(64px,19vw,290px)]">
          DreamForge
        </p>
      </div>

      <div className="wrap flex flex-col gap-3 border-t border-line py-7 text-[13px] text-faint md:flex-row md:items-center md:justify-between">
        <p>© {new Date().getFullYear()} DreamForge. Chennai, India.</p>
        <p className="flex flex-wrap gap-x-5 gap-y-2">
          <Link className="link hover:text-ink" href="/privacy">Privacy</Link>
          <Link className="link hover:text-ink" href="/terms">Terms</Link>
          <Link className="link hover:text-ink" href="/credits.html">Photo credits</Link>
        </p>
      </div>
    </footer>
  );
}
