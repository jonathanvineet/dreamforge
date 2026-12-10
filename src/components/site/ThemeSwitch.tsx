"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";

type Theme = "night" | "day";
type VTDocument = Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };

/**
 * Night and day. A small switch in the dock: the knob slides to the sun or the moon, and the new theme opens across
 * the page as a circle from the switch itself (a view transition where the browser has one, an instant swap where it
 * doesn't or motion is reduced). The choice is kept in localStorage and set before paint by the root layout.
 */
export function ThemeSwitch({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("night");
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => { setTheme(document.documentElement.dataset.theme === "day" ? "day" : "night"); }, []);

  const flip = () => {
    const next: Theme = theme === "day" ? "night" : "day";
    const apply = () => {
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("df-theme", next); } catch { /* private mode: the switch still works for this visit */ }
      setTheme(next);
    };
    const d = document as VTDocument;
    if (!d.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches || !btn.current) { apply(); return; }
    const r = btn.current.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = d.startViewTransition(() => flushSync(apply));
    vt.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 700, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" },
      );
    });
  };

  const day = theme === "day";
  return (
    <button
      ref={btn}
      type="button"
      role="switch"
      aria-checked={day}
      aria-label="Day mode"
      title={day ? "Switch to night" : "Switch to day"}
      onClick={flip}
      className={`relative grid h-10 w-[72px] shrink-0 grid-cols-2 place-items-center rounded-full bg-fg/[0.07] text-muted shadow-[inset_0_0_0_1px_rgb(var(--fg)/0.08)] transition-colors hover:bg-fg/[0.1] ${className}`}
    >
      <span aria-hidden="true" className={`absolute left-1 top-1 h-8 w-8 rounded-full bg-ink shadow-[0_2px_8px_rgb(0_0_0/0.25)] transition-transform duration-500 ease-[cubic-bezier(.3,1.3,.5,1)] ${day ? "translate-x-8" : ""}`} />
      <Moon size={15} strokeWidth={1.8} aria-hidden="true" className={`relative transition-colors duration-300 ${day ? "" : "text-ground"}`} />
      <Sun size={15} strokeWidth={1.8} aria-hidden="true" className={`relative transition-colors duration-300 ${day ? "text-ground" : ""}`} />
    </button>
  );
}
