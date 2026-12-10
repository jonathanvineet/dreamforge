import type { Service } from "@/content/services";

/* The pictures on the service pages. Software and automation show the kind of thing we build as live HTML; the
   hardware pages show photographs (stand-ins until the team's own arrive, see STAND-INS.md). */

export function ServiceVisual({ service, priority = false }: { service: Service; priority?: boolean }) {
  const v = service.visual;
  if (v.kind === "software") return <SoftwareUI />;
  if (v.kind === "automation") return <AutomationUI />;
  return (
    <div className="frame ticks aspect-[4/3.4] w-full">
      <img src={v.src} srcSet={v.srcSet} sizes="(min-width: 1024px) 46vw, 100vw" alt={v.alt} style={{ objectPosition: v.pos }}
        loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async" data-source={v.standIn ? "stand-in" : "own"} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0b0c]/50 via-transparent to-transparent" />
    </div>
  );
}

const ORDERS = [
  { id: "SO-1042", who: "Kaveri Textiles", what: "Dye-house controller, 4 units", due: "12 Dec", state: "In production", tone: "ember" },
  { id: "SO-1041", who: "Annai Stores", what: "Billing terminal licence", due: "11 Dec", state: "Ready", tone: "green" },
  { id: "SO-1039", who: "Marina Dental", what: "Booking portal, phase 2", due: "18 Dec", state: "In review", tone: "blue" },
  { id: "SO-1036", who: "Coastal Agro", what: "Tank sensors, 12 units", due: "20 Dec", state: "Awaiting parts", tone: "muted" },
] as const;

const TONE: Record<string, string> = {
  ember: "bg-[rgb(255_106_26/0.14)] text-[#ff9a6b]",
  green: "bg-[rgb(70_200_120/0.13)] text-[#7fdca3]",
  blue: "bg-[rgb(90_150_255/0.14)] text-[#9dbbff]",
  muted: "bg-white/[0.06] text-muted",
};

/** An order-management screen: the sort of ERP module we build. Sample data, drawn in HTML. */
export function SoftwareUI() {
  return (
    <div className="frame select-none bg-[#131315] text-[13px] shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)]" role="img" aria-label="An order management screen with open orders, their customers, due dates and status">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-white/10" /><span className="h-2.5 w-2.5 rounded-full bg-white/10" /><span className="h-2.5 w-2.5 rounded-full bg-white/10" />
        <span className="mono ml-3 rounded-md bg-white/[0.04] px-3 py-1 text-[11px] text-faint">ops.yourcompany.in/orders</span>
      </div>
      <div className="grid grid-cols-[132px_1fr] max-sm:grid-cols-1">
        <aside className="grid content-start gap-1 border-r border-line p-3 text-muted max-sm:hidden">
          {["Orders", "Production", "Stock", "Quotes", "Customers", "Reports"].map((x, i) => (
            <span key={x} className={`rounded-lg px-3 py-2 ${i === 0 ? "bg-white/[0.06] text-ink" : ""}`}>{x}</span>
          ))}
        </aside>
        <div className="grid gap-4 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[16px] font-medium text-ink">Open orders</p>
            <span className="rounded-full bg-ember px-3 py-1.5 text-[12px] font-medium text-ember-ink">New order</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[["Open", "42"], ["Due this week", "9"], ["Stock alerts", "3"]].map(([k, v], i) => (
              <div key={k} className="rounded-xl border border-line bg-white/[0.02] p-3">
                <p className="text-[11px] text-faint">{k}</p>
                <p className={`mono mt-1 text-[20px] ${i === 2 ? "text-[#ff9a6b]" : "text-ink"}`}>{v}</p>
              </div>
            ))}
          </div>
          <div className="overflow-hidden rounded-xl border border-line">
            {ORDERS.map((o, i) => (
              <div key={o.id} className={`grid grid-cols-[64px_1fr_auto] items-center gap-3 px-3 py-2.5 ${i ? "border-t border-line" : ""}`}>
                <span className="mono text-[11px] text-faint">{o.id}</span>
                <span className="min-w-0">
                  <span className="block truncate text-ink">{o.who}</span>
                  <span className="block truncate text-[12px] text-faint">{o.what} · due {o.due}</span>
                </span>
                <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] ${TONE[o.tone]}`}>{o.state}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** A workflow: an enquiry arrives, an AI step reads it, three lanes act on it, one asks a person. Pulses run three times. */
export function AutomationUI() {
  const lanes = [
    { y: 70, label: "Create CRM lead", sub: "Zoho · owner assigned" },
    { y: 170, label: "Send quote PDF", sub: "WhatsApp · template 4" },
    { y: 270, label: "Ask a person", sub: "Unsure · confidence 0.62" },
  ];
  return (
    <div className="frame select-none bg-[#131315] p-5 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)] sm:p-7" role="img" aria-label="An automation workflow: a WhatsApp enquiry is classified by an AI step, then creates a CRM lead, sends a quote, or asks a person when unsure">
      <div className="mb-5 flex items-center justify-between">
        <span className="mono text-[11px] text-faint">workflow / enquiry-intake</span>
        <span className="flex items-center gap-2 text-[12px] text-[#7fdca3]"><span className="h-1.5 w-1.5 rounded-full bg-[#7fdca3]" />Active · 214 runs this week</span>
      </div>
      <svg viewBox="0 0 560 340" className="w-full" aria-hidden="true">
        <defs>
          <linearGradient id="lane" x1="0" x2="1"><stop offset="0" stopColor="#ff5b1f" stopOpacity=".7" /><stop offset="1" stopColor="#ff5b1f" stopOpacity=".15" /></linearGradient>
        </defs>
        {/* trunk */}
        <path d="M130 170 H200" stroke="rgb(255 255 255 / .18)" strokeWidth="1.5" fill="none" />
        <path d="M130 170 H200" stroke="#ff5b1f" strokeWidth="2" fill="none" className="pulse" />
        {lanes.map((l, i) => (
          <g key={l.label}>
            <path d={`M330 170 C 370 170, 360 ${l.y}, 400 ${l.y}`} stroke="rgb(255 255 255 / .18)" strokeWidth="1.5" fill="none" />
            <path d={`M330 170 C 370 170, 360 ${l.y}, 400 ${l.y}`} stroke="url(#lane)" strokeWidth="2" fill="none" className="pulse" style={{ animationDelay: `${0.5 + i * 0.25}s` }} />
          </g>
        ))}
        {/* input */}
        <g>
          <rect x="4" y="138" width="126" height="64" rx="14" fill="#1a1a1d" stroke="rgb(255 255 255 / .14)" />
          <circle cx="30" cy="170" r="11" fill="#25d366" />
          <path d="M25 175l1.2-3.6a6 6 0 1 1 2.3 2.2z" fill="#fff" />
          <text x="50" y="166" fill="#f3f3f1" fontSize="13" fontFamily="var(--font-sans)">WhatsApp</text>
          <text x="50" y="184" fill="#9c9ca3" fontSize="11" fontFamily="var(--font-sans)">New enquiry</text>
        </g>
        {/* the AI step */}
        <g>
          <rect x="200" y="124" width="130" height="92" rx="16" fill="#1d1d20" stroke="#ff5b1f" strokeOpacity=".7" />
          <text x="216" y="152" fill="#ff9a6b" fontSize="10" fontFamily="var(--font-mono)" letterSpacing=".06em">AI STEP</text>
          <text x="216" y="174" fill="#f3f3f1" fontSize="14" fontFamily="var(--font-sans)">Read and sort</text>
          <text x="216" y="194" fill="#9c9ca3" fontSize="11" fontFamily="var(--font-sans)">Intent, product, urgency</text>
        </g>
        {lanes.map((l, i) => (
          <g key={l.label + "n"}>
            <rect x="400" y={l.y - 30} width="156" height="60" rx="14" fill="#1a1a1d" stroke={i === 2 ? "rgb(255 91 31 / .5)" : "rgb(255 255 255 / .14)"} strokeDasharray={i === 2 ? "4 4" : undefined} />
            <text x="416" y={l.y - 4} fill="#f3f3f1" fontSize="13" fontFamily="var(--font-sans)">{l.label}</text>
            <text x="416" y={l.y + 15} fill="#9c9ca3" fontSize="11" fontFamily="var(--font-sans)">{l.sub}</text>
          </g>
        ))}
      </svg>
      <div className="mt-5 grid gap-2 rounded-xl border border-line bg-white/[0.02] p-4">
        <p className="text-[12px] text-faint">Customer</p>
        <p className="text-ink">Can you print 200 name badges with our logo by Friday?</p>
        <p className="mt-2 text-[12px] text-faint">Read as</p>
        <p className="mono text-[12px] text-[#ff9a6b]">bulk_order · badges · qty 200 · due Fri · quote</p>
      </div>
      <style>{`.pulse{stroke-dasharray:18 400;stroke-dashoffset:418;animation:pulse 2.6s cubic-bezier(.4,0,.2,1) 3 both}@keyframes pulse{to{stroke-dashoffset:0}}@media (prefers-reduced-motion:reduce){.pulse{animation:none;stroke-dasharray:none;opacity:.5}}`}</style>
    </div>
  );
}
