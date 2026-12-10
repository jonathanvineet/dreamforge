import type { Service } from "@/content/services";

/** A small picture of a discipline: its photograph, or for software and automation a drawn miniature of the UI. */
export function ServiceThumb({ service }: { service: Service }) {
  if (service.thumb) {
    return <img src={service.thumb} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" />;
  }
  if (service.slug === "software") {
    return (
      <div className="grid h-full w-full grid-cols-[22%_1fr] gap-2 bg-[#131315] p-3 transition-transform duration-700 ease-out group-hover:scale-[1.03]" aria-hidden="true">
        <div className="grid content-start gap-1.5">{[1, 0, 0, 0].map((a, i) => <span key={i} className={`h-2 rounded-sm ${a ? "bg-white/20" : "bg-white/[0.07]"}`} />)}</div>
        <div className="grid content-start gap-2">
          <div className="grid grid-cols-3 gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="h-7 rounded-md border border-white/10 bg-white/[0.03]" />)}</div>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-2"><span className="h-2 flex-1 rounded-sm bg-white/[0.08]" /><span className={`h-2.5 w-8 rounded-full ${i === 0 ? "bg-[#ff5b1f]/60" : i === 1 ? "bg-emerald-400/40" : "bg-white/10"}`} /></div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="relative h-full w-full bg-[#131315] transition-transform duration-700 ease-out group-hover:scale-[1.03]" aria-hidden="true">
      <svg viewBox="0 0 200 120" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid meet">
        <path d="M42 60H80M120 60C140 60 136 28 156 28M120 60H156M120 60C140 60 136 92 156 92" stroke="#ff5b1f" strokeOpacity=".55" strokeWidth="1.5" fill="none" />
        <rect x="14" y="48" width="28" height="24" rx="6" fill="#25d366" fillOpacity=".85" />
        <rect x="80" y="44" width="40" height="32" rx="8" fill="#1d1d20" stroke="#ff5b1f" />
        {[28, 60, 92].map((y) => <rect key={y} x="156" y={y - 10} width="32" height="20" rx="5" fill="#1a1a1d" stroke="rgba(255,255,255,.2)" />)}
      </svg>
    </div>
  );
}
