"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, Menu, ShoppingBag, X } from "lucide-react";
import { SERVICES } from "@/content/services";
import { useCart } from "@/context/CartContext";
import { Arrow, Mark } from "./ui";
import { ThemeSwitch } from "./ThemeSwitch";

const LINKS = [
  { href: "/services", label: "Services", panel: true },
  { href: "/about", label: "About" },
  { href: "/shop", label: "Shop" },
  { href: "/quote", label: "3D print quote" },
] as const;

const isActive = (path: string, href: string) => path === href || path.startsWith(href + "/");

/**
 * The navigation: one frosted iOS-material bar floating at the top, with words.
 * A lit pill slides under the item you point at (and rests on the page you're on), like an iOS segmented control;
 * Services drops a frosted panel of the six disciplines. On a phone the bar folds to the mark and a Menu button that
 * opens the same links as a frosted sheet.
 */
export function Dock() {
  const path = usePathname() ?? "/";
  const { itemCount } = useCart();
  const [panel, setPanel] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => { setPanel(false); setSheet(false); }, [path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!panel && !sheet) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setPanel(false); setSheet(false); trigger.current?.focus(); } };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panel && !panelRef.current?.contains(t) && !trigger.current?.contains(t)) setPanel(false);
    };
    document.addEventListener("keydown", onKey); document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [panel, sheet]);
  useEffect(() => {
    document.documentElement.style.overflow = sheet ? "hidden" : "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [sheet]);

  // the sliding pill
  const moveTo = useCallback((el: HTMLElement | null) => {
    const p = pill.current, l = list.current;
    if (!p || !l) return;
    if (!el) { p.style.opacity = "0"; return; }
    const a = el.getBoundingClientRect(), b = l.getBoundingClientRect();
    p.style.opacity = "1";
    p.style.width = `${a.width}px`;
    p.style.transform = `translateX(${a.left - b.left}px)`;
  }, []);
  const rest = useCallback(() => moveTo(list.current?.querySelector<HTMLElement>("[data-current]") ?? null), [moveTo]);
  useLayoutEffect(() => { rest(); }, [path, rest]);
  useEffect(() => { window.addEventListener("resize", rest); document.fonts?.ready.then(rest); return () => window.removeEventListener("resize", rest); }, [rest]);

  const item = "relative z-[1] flex h-10 items-center gap-1.5 rounded-full px-4 text-[15px] font-medium tracking-[-0.01em] transition-colors duration-200";

  return (
    <>
      <a href="#main" className="btn btn-primary btn-sm fixed left-4 top-4 z-[70] -translate-y-24 focus:translate-y-0">Skip to content</a>

      <header className={`pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 transition-[padding] duration-300 ${scrolled ? "pt-3" : "pt-4 md:pt-5"}`}>
        <nav aria-label="Main" className="dock-bar pointer-events-auto relative flex h-[58px] w-full max-w-[880px] items-center gap-2 rounded-[22px] pl-4 pr-2 md:w-auto">
          <Link href="/" className="mr-2 flex h-10 items-center gap-2.5 rounded-full pr-2" aria-label="DreamForge home">
            <Mark size={20} />
            <span className="text-[16px] font-semibold tracking-[-0.03em]">DreamForge</span>
          </Link>

          <ul ref={list} onPointerLeave={rest} className="relative hidden items-center md:flex">
            <span ref={pill} aria-hidden="true" className="absolute left-0 top-0 h-10 rounded-full bg-fg/[0.1] opacity-0 shadow-[inset_0_1px_0_rgb(255_255_255/0.1)] transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(.3,1.25,.5,1)]" />
            {LINKS.map((l) => {
              const on = isActive(path, l.href);
              const cls = `${item} ${on ? "text-ink" : "text-muted hover:text-ink"}`;
              return (
                <li key={l.href} onPointerEnter={(e) => moveTo(e.currentTarget.firstElementChild as HTMLElement)}>
                  {"panel" in l ? (
                    <button ref={trigger} type="button" className={cls} data-current={on || undefined} aria-expanded={panel} aria-controls="services-panel" onClick={() => setPanel((v) => !v)}>
                      {l.label}<ChevronDown size={14} className={`transition-transform duration-300 ${panel ? "rotate-180" : ""}`} />
                    </button>
                  ) : (
                    <Link href={l.href} className={cls} data-current={on || undefined} aria-current={on ? "page" : undefined}>{l.label}</Link>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="ml-auto flex items-center gap-1.5 md:ml-3">
            <ThemeSwitch />
            <Link href="/cart" onClick={() => { setPanel(false); setSheet(false); }} className="relative grid h-10 w-10 place-items-center rounded-full text-muted transition-colors hover:bg-fg/[0.08] hover:text-ink aria-[current=page]:bg-fg/[0.1] aria-[current=page]:text-ink" aria-label={`Cart, ${itemCount} item${itemCount === 1 ? "" : "s"}`} aria-current={path === "/cart" ? "page" : undefined}>
              <ShoppingBag size={18} strokeWidth={1.7} />
              {itemCount > 0 && (
                <span className="absolute right-0.5 top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-ember px-1 text-[10px] font-semibold text-ember-ink">{itemCount}</span>
              )}
            </Link>
            <Link href="/contact" className="btn btn-primary btn-sm hidden h-10 min-h-0 sm:inline-flex">Start a project</Link>
            <button type="button" className="grid h-10 w-10 place-items-center rounded-full text-ink transition-colors hover:bg-fg/[0.08] md:hidden" aria-expanded={sheet} aria-controls="menu-sheet" aria-label={sheet ? "Close menu" : "Open menu"} onClick={() => setSheet((v) => !v)}>
              {sheet ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          {panel && (
            <div id="services-panel" ref={panelRef} className="dock-bar dock-panel absolute left-0 right-0 top-[calc(100%+10px)] rounded-[22px] p-2">
              <ul className="grid grid-cols-2 gap-1">
                {SERVICES.map((s) => (
                  <li key={s.slug}>
                    <Link href={`/services/${s.slug}`} className="grid gap-1 rounded-[16px] px-4 py-3.5 transition-colors hover:bg-fg/[0.07]">
                      <span className="text-[15px] font-medium text-ink">{s.name}</span>
                      <span className="text-[13px] leading-snug text-muted">{s.short}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/services" className="mt-1 flex items-center justify-between rounded-[16px] border-t border-line px-4 py-3 text-[14px] text-muted transition-colors hover:bg-fg/[0.05] hover:text-ink">How the six work together <Arrow /></Link>
            </div>
          )}

          {sheet && (
            <div id="menu-sheet" className="dock-bar dock-panel absolute left-0 right-0 top-[calc(100%+10px)] max-h-[calc(100svh-100px)] overflow-auto rounded-[22px] p-2 md:hidden">
              <ul className="grid">
                {LINKS.filter((l) => !("panel" in l)).map((l) => (
                  <li key={l.href}><Link href={l.href} className="flex min-h-[52px] items-center rounded-[14px] px-4 text-[18px] font-medium">{l.label}</Link></li>
                ))}
              </ul>
              <p className="px-4 pb-2 pt-4 font-mono text-[11px] uppercase tracking-[0.08em] text-faint">Services</p>
              <ul className="grid">
                {SERVICES.map((s) => (
                  <li key={s.slug}><Link href={`/services/${s.slug}`} className="flex min-h-[48px] items-center rounded-[14px] px-4 text-[16px] text-muted">{s.name}</Link></li>
                ))}
              </ul>
              <Link href="/contact" className="btn btn-primary mt-3 w-full">Start a project</Link>
            </div>
          )}
        </nav>
      </header>
    </>
  );
}
