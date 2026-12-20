"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { useProducts, type CatalogueProduct, type ProductCategory } from "@/lib/catalogue";
import { useCart } from "@/context/CartContext";
import { MAX_CART_LINES, MAX_QUANTITY } from "@/lib/cart";
import { Arrow } from "@/components/site/ui";
import { inr } from "@/components/site/CartDrawer";

const CATEGORIES: ProductCategory[] = ["Desk & Functional", "Sculptures & Decor", "Custom Gifts & Wearables", "Gaming & Anime", "Pop Culture & Sports"];
export function Shop() {
  const { products, loading, error } = useProducts();
  const [cat, setCat] = useState<ProductCategory | "All">("All");
  const [open, setOpen] = useState<CatalogueProduct | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const shown = useMemo(() => (cat === "All" ? products : products.filter((p) => p.category === cat)), [products, cat]);
  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c, products.filter((p) => p.category === c).length])), [products]);

  return (
    <>
      <div className="sticky top-3 z-30 -mx-[var(--gut)] mb-10 overflow-x-auto px-[var(--gut)] py-2 md:top-[88px]" role="group" aria-label="Filter by category">
        <div className="glass flex w-max gap-1 rounded-full p-1.5">
          {(["All", ...CATEGORIES] as const).map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}
              className={`flex h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[14px] transition-colors ${cat === c ? "bg-ink text-ground" : "text-muted hover:bg-fg/[0.06] hover:text-ink"}`}>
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

      {open && <ProductSheet product={open} onClose={close} />}
    </>
  );
}

function ProductSheet({ product: p, onClose }: { product: CatalogueProduct; onClose: () => void }) {
  const { addItem, openDrawer, items, ready } = useCart();
  const [quantity, setQuantity] = useState(1);
  const ref = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const previousOverflow = document.documentElement.style.overflow;
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab") return;
      const controls = ref.current?.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]");
      if (!controls?.length) return;
      const first = controls[0], last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.style.overflow = previousOverflow; prev?.focus(); };
  }, [onClose]);

  const existing = items.find((item) => item.productId === p.id);
  const limit = MAX_QUANTITY - (existing?.quantity ?? 0);
  const qty = Math.min(quantity, Math.max(1, limit));
  const previousConfiguration = !!existing && existing.filamentColor !== "as_shown";
  const cartFull = !existing && items.length >= MAX_CART_LINES;
  const customHref = `/contact?${new URLSearchParams({ service: "fabrication", product: p.title, quantity: String(qty) })}`;

  const add = () => {
    if (!ready || p.base_price === null || limit < 1 || cartFull || previousConfiguration) return;
    addItem({
      productId: p.id, title: p.title, image: p.image_url, category: p.category, basePrice: p.base_price, dimensions: p.dimensions,
      quantity: qty, filamentColor: "as_shown", specialColorNote: "", layerHeight: "0.20mm", postFinish: "Standard Raw Print",
    });
    onClose();
    toast.success(`${p.title} added to the cart`, { action: { label: "View cart", onClick: openDrawer } });
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] grid items-end bg-black/60 p-3 md:place-items-center md:p-6" onClick={onClose}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="product-sheet-title" onClick={(e) => e.stopPropagation()}
        className="product-sheet relative grid max-h-[92svh] w-full max-w-[980px] overflow-y-auto rounded-[24px] border border-line-strong bg-surface shadow-[0_24px_80px_-28px_rgb(0_0_0/0.7)] outline-none md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <button ref={closeButton} type="button" onClick={onClose} className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full border border-line-strong bg-surface text-muted transition-colors hover:bg-raised hover:text-ink md:right-5 md:top-5" aria-label="Close product details"><X size={18} /></button>
        <div className="relative h-[min(40svh,340px)] bg-raised md:h-auto md:min-h-[470px]">
          {p.image_url ? <img src={p.image_url} alt={p.title} className="absolute inset-0 h-full w-full object-contain" /> : <div className="absolute inset-0 grid place-content-center p-8 text-center text-muted">{p.title}</div>}
        </div>
        <div className="flex min-w-0 flex-col gap-6 p-6 sm:p-8 md:gap-8 md:p-10">
          <div className="grid gap-3 md:pr-9">
            <p className="text-[13px] text-muted">{p.category.replace("&", "and")}</p>
            <h2 id="product-sheet-title" className="h2 !text-[clamp(28px,3.1vw,40px)] break-words">{p.title}</h2>
            {p.dimensions && <p className="text-sm text-muted">{p.dimensions}</p>}
          </div>
          {p.description && <p className="body text-sm leading-relaxed">{p.description}</p>}
          <div className="mt-auto grid gap-5 border-t border-line pt-5 md:pt-7">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="grid gap-2">
                <span id="product-quantity" className="text-sm font-medium">Quantity</span>
                <div role="group" aria-labelledby="product-quantity" className="flex w-fit items-center rounded-full border border-line-strong">
                  <button type="button" disabled={qty <= 1} className="grid h-11 w-11 place-items-center text-muted hover:text-ink disabled:opacity-40" onClick={() => setQuantity(qty - 1)} aria-label="One fewer"><Minus size={15} /></button>
                  <span className="mono w-8 text-center" aria-live="polite">{qty}</span>
                  <button type="button" disabled={qty >= limit} className="grid h-11 w-11 place-items-center text-muted hover:text-ink disabled:opacity-40" onClick={() => setQuantity(qty + 1)} aria-label="One more"><Plus size={15} /></button>
                </div>
              </div>
              <div className="grid gap-1 text-right">
                <span className="text-sm text-muted">{p.base_price === null ? "Custom pricing" : qty > 1 ? `${inr(p.base_price)} each` : "Price"}</span>
                <span className="mono text-[clamp(23px,2.5vw,30px)] leading-tight text-ink" aria-live="polite">{p.base_price === null ? "On request" : inr(p.base_price * qty)}</span>
              </div>
            </div>
            {previousConfiguration ? <p className="text-sm text-muted">You already have a customised version in your cart. <Link href="/cart" className="underline text-ink">Review it here.</Link></p> : (cartFull || limit < 1) && <p className="text-sm text-muted">Your cart has reached its limit for this order.</p>}
            {p.base_price !== null && <button type="button" disabled={!ready || previousConfiguration || limit < 1 || cartFull} className="btn btn-primary w-full" onClick={add}>Add to cart <Arrow /></button>}
            <Link href={customHref} className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-strong px-3 text-center text-sm font-medium text-ink transition-colors hover:border-fg/35 hover:bg-fg/[0.04]">Custom request or bulk order <Arrow /></Link>
          </div>
        </div>
      </div>
    </div>, document.body
  );
}
