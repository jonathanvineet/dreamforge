"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { useProducts, type CatalogueProduct, type ProductCategory } from "@/lib/catalogue";
import { useCart, type FilamentColor } from "@/context/CartContext";
import { Arrow } from "@/components/site/ui";
import { inr } from "@/components/site/CartDrawer";

const CATEGORIES: ProductCategory[] = ["Desk & Functional", "Sculptures & Decor", "Custom Gifts & Wearables", "Gaming & Anime", "Pop Culture & Sports"];
const COLOURS: { id: FilamentColor; label: string; swatch: string }[] = [
  { id: "black", label: "Black", swatch: "#141414" },
  { id: "white", label: "White", swatch: "#f3f3f1" },
  { id: "grey", label: "Grey", swatch: "#66666d" },
  { id: "special", label: "Custom", swatch: "conic-gradient(#ff5b1f, #ffd23f, #3fd1ff, #b5ff3f, #ff5b1f)" },
];
const FINISHES = [
  { value: "Standard Raw Print", label: "Raw", note: "Supports removed" },
  { value: "Hand-Sanded & Smoothed", label: "Sanded", note: "+ ₹90" },
  { value: "Primer Coated & Ready to Paint", label: "Primed", note: "+ ₹160" },
];

export function Shop() {
  const { products, loading, error } = useProducts();
  const [cat, setCat] = useState<ProductCategory | "All">("All");
  const [open, setOpen] = useState<CatalogueProduct | null>(null);
  const shown = useMemo(() => (cat === "All" ? products : products.filter((p) => p.category === cat)), [products, cat]);
  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c, products.filter((p) => p.category === c).length])), [products]);

  return (
    <>
      <div className="sticky top-3 z-30 -mx-[var(--gut)] mb-10 overflow-x-auto px-[var(--gut)] py-2 md:top-[88px]" role="group" aria-label="Filter by category">
        <div className="glass flex w-max gap-1 rounded-full p-1.5">
          {(["All", ...CATEGORIES] as const).map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}
              className={`flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[14px] transition-colors ${cat === c ? "bg-ink text-ground" : "text-muted hover:bg-white/[0.06] hover:text-ink"}`}>
              {c.replace("&", "and")}
              {!loading && <span className={`mono text-[11px] ${cat === c ? "text-ground/60" : "text-faint"}`}>{c === "All" ? products.length : counts[c]}</span>}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="card p-6 text-muted" role="alert">The catalogue could not load just now. Please refresh, or ask us on WhatsApp.</p>}

      <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => (
              <li key={i} className="grid gap-3" aria-hidden="true">
                <div className="aspect-[4/5] animate-pulse rounded-[22px] bg-surface" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-surface" />
              </li>
            ))
          : shown.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => setOpen(p)} className="group grid w-full gap-4 text-left">
                  <div className="frame aspect-[4/5] w-full transition-transform duration-300 ease-out group-hover:-translate-y-0.5">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.title} loading="lazy" decoding="async" className="transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
                    ) : (
                      <span className="grid h-full place-items-center p-6 text-center text-muted">{p.title}</span>
                    )}
                    {p.featured && <span className="mono absolute left-3 top-3 rounded-full bg-ground/70 px-2.5 py-1 text-[10px] uppercase tracking-[0.08em] text-ink backdrop-blur">Popular</span>}
                  </div>
                  <span className="grid gap-1 px-1">
                    <span className="font-medium leading-snug text-ink">{p.title}</span>
                    <span className="flex items-baseline justify-between gap-3 text-[14px] text-muted">
                      <span className="truncate">{p.category.replace("&", "and")}</span>
                      {p.base_price != null && <span className="mono text-ink">{inr(p.base_price)}</span>}
                    </span>
                  </span>
                </button>
              </li>
            ))}
      </ul>

      {!loading && !error && shown.length === 0 && <p className="py-16 text-center text-muted">Nothing in this category yet.</p>}

      {open && <ProductSheet product={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function ProductSheet({ product: p, onClose }: { product: CatalogueProduct; onClose: () => void }) {
  const { addItem, openDrawer } = useCart();
  const [colour, setColour] = useState<FilamentColor>("black");
  const [note, setNote] = useState("");
  const [finish, setFinish] = useState(FINISHES[0].value);
  const [qty, setQty] = useState(1);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.style.overflow = ""; prev?.focus(); };
  }, [onClose]);

  const surcharge = (finish.includes("Sanded") ? 90 : finish.includes("Primer") ? 160 : 0) + (colour === "special" ? 60 : 0);
  const unit = (p.base_price ?? 0) + surcharge;

  const add = () => {
    addItem({
      productId: p.id, title: p.title, image: p.image_url, category: p.category, basePrice: p.base_price ?? 0, dimensions: p.dimensions,
      quantity: qty, filamentColor: colour, specialColorNote: note, layerHeight: "0.20mm", postFinish: finish,
    });
    onClose();
    toast.success(`${p.title} added to the cart`, { action: { label: "View cart", onClick: openDrawer } });
  };

  return (
    <div className="fixed inset-0 z-[60] grid items-end bg-black/60 p-3 md:place-items-center md:p-6" onClick={onClose}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={p.title} onClick={(e) => e.stopPropagation()}
        className="glass grid max-h-[92svh] w-full max-w-[980px] overflow-y-auto rounded-[28px] outline-none md:grid-cols-2 md:overflow-hidden">
        <div className="relative aspect-square bg-surface md:aspect-auto md:min-h-[560px]">
          {p.image_url && <img src={p.image_url} alt={p.title} className="absolute inset-0 h-full w-full object-cover" />}
        </div>
        <div className="grid content-start gap-7 p-6 sm:p-8 md:overflow-y-auto">
          <div className="flex items-start justify-between gap-4">
            <div className="grid gap-2">
              <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">{p.category.replace("&", "and")}</p>
              <p className="h2 !text-[clamp(28px,3vw,38px)]">{p.title}</p>
              {p.dimensions && <p className="text-[14px] text-muted">{p.dimensions} · PLA</p>}
            </div>
            <button type="button" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line-strong text-muted hover:text-ink" aria-label="Close"><X size={18} /></button>
          </div>
          {p.description && <p className="body">{p.description}</p>}

          <fieldset className="grid gap-3">
            <legend className="mb-3 text-[14px] font-medium">Colour</legend>
            <div className="grid grid-cols-4 gap-2">
              {COLOURS.map((c) => (
                <button key={c.id} type="button" aria-pressed={colour === c.id} onClick={() => setColour(c.id)} className="option flex-col !gap-2 py-3">
                  <span className="h-6 w-6 rounded-full border border-white/20" style={{ background: c.swatch }} />
                  <span className="text-[13px]">{c.label}</span>
                </button>
              ))}
            </div>
            {colour === "special" && <input className="input" placeholder="Which colour? We confirm availability (+ ₹60)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Custom colour" />}
          </fieldset>

          <fieldset>
            <legend className="mb-3 text-[14px] font-medium">Finish</legend>
            <div className="grid grid-cols-3 gap-2">
              {FINISHES.map((f) => (
                <button key={f.value} type="button" aria-pressed={finish === f.value} onClick={() => setFinish(f.value)} className="option flex-col !gap-0.5 py-3">
                  <span className="text-[14px]">{f.label}</span><span className="text-[12px] text-faint">{f.note}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex items-center justify-between gap-4 border-t border-line pt-6">
            <div className="flex items-center rounded-full border border-line-strong">
              <button type="button" className="grid h-11 w-11 place-items-center text-muted hover:text-ink" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="One fewer"><Minus size={15} /></button>
              <span className="mono w-8 text-center" aria-live="polite">{qty}</span>
              <button type="button" className="grid h-11 w-11 place-items-center text-muted hover:text-ink" onClick={() => setQty((q) => q + 1)} aria-label="One more"><Plus size={15} /></button>
            </div>
            <span className="mono text-[22px] text-ink">{inr(unit * qty)}</span>
          </div>
          <div className="grid gap-3">
            <button type="button" className="btn btn-primary w-full" onClick={add}>Add to cart <Arrow /></button>
            <Link href={`/contact?service=fabrication`} className="btn btn-ghost w-full">Ask for a change or a bulk order</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
