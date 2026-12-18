"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { cartLinePrice, MAX_QUANTITY } from "@/lib/cart";
import { Arrow } from "./ui";

import { inr } from "@/lib/cart";

export { inr }; // (lives in lib/cart so server pages can use it too)

export function CartDrawer() {
  const { items, isOpen, closeDrawer, subtotal, removeItem, updateItem } = useCart();
  const router = useRouter();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => { panel.current?.toggleAttribute("inert", !isOpen); }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.documentElement.style.overflow = ""; prev?.focus(); };
  }, [isOpen, closeDrawer]);

  const checkout = () => { closeDrawer(); router.push("/cart"); };
  const hasCustom = items.some((item) => item.custom);

  return (
    <>
      <div className={`fixed inset-0 z-[60] bg-black/55 transition-opacity duration-300 ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={closeDrawer} aria-hidden="true" />
      <div id="shop-cart" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Your cart" aria-hidden={!isOpen}
        className={`glass fixed bottom-3 right-3 top-3 z-[61] flex w-[min(440px,calc(100vw-24px))] flex-col rounded-[28px] outline-none transition-transform duration-500 ease-out ${isOpen ? "translate-x-0" : "translate-x-[calc(100%+24px)]"}`}>
        <div className="flex items-center justify-between px-6 pb-4 pt-5">
          <p className="text-[20px] font-medium">Your cart</p>
          <button type="button" onClick={closeDrawer} className="grid h-11 w-11 place-items-center rounded-full text-muted transition-colors hover:bg-fg/[0.06] hover:text-ink" aria-label="Close cart"><X size={18} /></button>
        </div>

        {items.length === 0 ? (
          <div className="grid flex-1 place-content-center gap-4 px-8 text-center">
            <p className="text-muted">Nothing in the cart yet.</p>
            <Link href="/shop" onClick={closeDrawer} className="btn btn-ghost mx-auto">Browse the shop</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto px-3">
              {items.map((i) => (
                <li key={i.productId} className="flex gap-4 rounded-[20px] p-3">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[14px] bg-surface">
                    {i.image && <img src={i.image} alt="" className="h-full w-full object-cover" />}
                  </div>
                  <div className="grid flex-1 content-start gap-1">
                    <p className="font-medium leading-snug">{i.title}</p>
                    <p className="text-[13px] text-muted">{i.filamentColor === "special" ? `Custom colour${i.specialColorNote ? `: ${i.specialColorNote}` : ""}` : i.filamentColor} · {i.postFinish.replace("Standard Raw Print", "Raw finish")}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-line-strong">
                        <button type="button" className="grid h-9 w-9 place-items-center text-muted hover:text-ink" aria-label={`One fewer ${i.title}`} onClick={() => (i.quantity > 1 ? updateItem(i.productId, { quantity: i.quantity - 1 }) : removeItem(i.productId))}><Minus size={14} /></button>
                        <span className="mono w-6 text-center text-[13px]" aria-live="polite">{i.quantity}</span>
                        <button type="button" disabled={i.quantity >= MAX_QUANTITY} className="grid h-9 w-9 place-items-center text-muted hover:text-ink disabled:opacity-40" aria-label={`One more ${i.title}`} onClick={() => updateItem(i.productId, { quantity: i.quantity + 1 })}><Plus size={14} /></button>
                      </div>
                      <span className="mono text-[14px]">{cartLinePrice(i) === null ? "Needs review" : inr(i.lineTotal)}</span>
                    </div>
                  </div>
                  <button type="button" onClick={() => removeItem(i.productId)} className="grid h-9 w-9 place-items-center self-start rounded-full text-faint hover:text-ink" aria-label={`Remove ${i.title}`}><Trash2 size={15} /></button>
                </li>
              ))}
            </ul>
            <div className="grid gap-4 border-t border-line px-6 py-5">
              <div className="flex items-baseline justify-between">
                <span className="text-muted">{hasCustom ? "Estimated subtotal" : "Subtotal"}</span>
                <span className="mono text-[20px] text-ink">{hasCustom && !subtotal ? "After review" : inr(subtotal)}</span>
              </div>
              <p className="text-[13px] text-muted">{hasCustom ? "We’ll confirm custom pricing and shipping." : "Shipping is added at checkout. Free over ₹500."}</p>
              <button type="button" onClick={checkout} className="btn btn-primary w-full">Review cart <Arrow /></button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
