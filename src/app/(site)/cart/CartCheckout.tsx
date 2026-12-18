"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Box, CheckCircle2, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { inr } from "@/components/site/CartDrawer";
import { Arrow } from "@/components/site/ui";
import { cartLinePrice, MAX_QUANTITY, MODEL_BUCKET, shopShipping, UUID_RE } from "@/lib/cart";
import { getCartFile } from "@/lib/cartFiles";
import { uploadToSignedUrlWithProgress } from "@/lib/supabase";

interface OrderResponse {
  id?: string;
  placed?: boolean;
  uploads?: { id: string; path: string; token: string }[];
  error?: string;
}

export function CartCheckout() {
  const { items, ready, subtotal, removeItem, updateItem, removeOrderedItems } = useCart();
  const submission = useRef<{ signature: string; id: string } | null>(null);
  const pending = useRef(false);
  const [progress, setProgress] = useState("");
  const [sent, setSent] = useState<{ loaded: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState("");
  const hasCustom = items.some((item) => item.custom);
  const manual = items.some((item) => cartLinePrice(item) === null);
  const shipping = hasCustom ? null : shopShipping(subtotal);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !items.length) return;
    pending.current = true;
    setError("");
    setProgress("Preparing your order…");
    const orderItems = items;
    const cartLines = items.map(({ productId, quantity, filamentColor, specialColorNote, layerHeight, postFinish, custom }) => ({ productId, quantity, filamentColor, specialColorNote, layerHeight, postFinish, custom }));
    const contact = Object.fromEntries(new FormData(event.currentTarget));
    const signature = JSON.stringify(cartLines);
    const storageKey = "dreamforge_checkout_attempt";
    try {
      if (!submission.current) {
        // Keep the same order ID after a lost response or page reload.
        try { submission.current = JSON.parse(sessionStorage.getItem(storageKey) ?? "null"); } catch { /* Retry within this page. */ }
      }
      if (submission.current?.signature !== signature || !UUID_RE.test(submission.current.id)) {
        submission.current = { signature, id: crypto.randomUUID() };
        try { sessionStorage.setItem(storageKey, JSON.stringify(submission.current)); } catch { /* Retry within this page. */ }
      }
      const { id } = submission.current;
      async function call(action: "prepare" | "submit"): Promise<OrderResponse> {
        const response = await fetch("/api/orders", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, action, contact, items: cartLines }),
        });
        const result: OrderResponse = await response.json();
        if (!response.ok) throw new Error(result.error ?? "The order could not be confirmed. Please try again.");
        return result;
      }
      let result = await call("prepare");
      if (!result.placed) {
        const queued = await Promise.all((result.uploads ?? []).map(async (upload) => {
          const item = orderItems.find((line) => line.productId === upload.id);
          const file = await getCartFile(upload.id);
          if (!item || !file || item.custom?.kind !== "model" || item.custom.bytes !== file.size) {
            throw new Error(`The file for ${item?.title ?? "a custom print"} is missing. Remove that item and add the model again.`);
          }
          return { upload, item, file };
        }));
        const total = queued.reduce((sum, { file }) => sum + file.size, 0);
        let done = 0;
        for (const [index, { upload, item, file }] of queued.entries()) {
          setProgress(queued.length > 1 ? `Uploading ${item.title} (${index + 1} of ${queued.length})` : `Uploading ${item.title}`);
          setSent({ loaded: done, total });
          try {
            await uploadToSignedUrlWithProgress(MODEL_BUCKET, upload.path, upload.token, file, (loaded) => setSent({ loaded: done + loaded, total }));
          } catch {
            throw new Error(`Couldn’t upload ${item.title}. Your cart is saved, so you can try again.`);
          }
          done += file.size;
          setSent({ loaded: done, total });
        }
        setSent((current) => ({ loaded: current?.total ?? 1, total: current?.total ?? 1 }));
        setProgress("Saving your order…");
        result = await call("submit");
      }
      if (!result.placed || result.id !== id) throw new Error("The order could not be confirmed. Please try again.");
      removeOrderedItems(orderItems);
      setPlaced(id);
      submission.current = null;
      try { sessionStorage.removeItem(storageKey); } catch { /* The order is already recorded. */ }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The order could not be placed. Please try again.");
    } finally {
      setProgress("");
      setSent(null);
      pending.current = false;
    }
  }

  if (placed) return (
    <div role="status" className="grid max-w-2xl justify-items-start gap-4 rounded-[24px] border border-line-strong bg-surface p-7 sm:p-9">
      <CheckCircle2 size={32} className="text-ember" />
      <h2 className="h2">Order received</h2>
      <p className="text-muted">We’ll contact you to confirm pricing, delivery and payment.</p>
      <p className="break-all text-sm">Order reference <span className="mono">{placed}</span></p>
      <Link href="/shop" className="btn btn-ghost mt-2">Continue shopping <Arrow /></Link>
    </div>
  );

  if (!ready) return <p className="text-muted" role="status">Loading your cart…</p>;
  if (!items.length) return (
    <div className="grid max-w-2xl justify-items-start gap-4 rounded-[24px] border border-line-strong bg-surface p-7 sm:p-9">
      <ShoppingBag size={27} className="text-ember" /><h2 className="h3">Your cart is empty</h2>
      <div className="flex flex-wrap gap-3"><Link href="/shop" className="btn btn-primary">Browse the shop <Arrow /></Link><Link href="/quote" className="btn btn-ghost">Configure a custom print</Link></div>
    </div>
  );

  return (
    <form onSubmit={submit} className="grid items-start gap-8 lg:grid-cols-12">
      <div className="grid min-w-0 gap-8 lg:col-span-7">
        <section aria-labelledby="cart-items" className="overflow-hidden rounded-[24px] border border-line-strong bg-surface">
          <h2 id="cart-items" className="h3 px-5 pt-5 sm:px-7 sm:pt-7">Prints in your cart</h2>
          <ul className="divide-y divide-line px-5 sm:px-7">
            {items.map((item) => {
              const price = cartLinePrice(item);
              return (
                <li key={item.productId} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-3 py-5 sm:gap-x-4">
                  <div className="grid h-12 w-12 place-items-center overflow-hidden rounded-xl border border-line bg-ground text-ember sm:h-16 sm:w-16">{item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : <Box size={22} />}</div>
                  <div className="min-w-0">
                    <p className="break-words font-medium">{item.title}</p>
                    <p className="text-sm text-muted">{item.custom?.kind === "model" ? `Custom print · ${item.custom.infill}% infill · ${item.layerHeight}` : item.custom?.kind === "design" ? "Design and print" : item.category}</p>
                    <p className="text-sm text-muted">{item.filamentColor === "special" ? `Custom colour${item.specialColorNote ? ` · ${item.specialColorNote}` : ""}` : item.filamentColor} · {item.postFinish.replace("Standard Raw Print", "Raw finish")}</p>
                    {item.custom?.kind === "design" && <p className="mt-1 break-words text-sm text-muted">{item.custom.brief}{item.custom.size ? ` · ${item.custom.size}` : ""}</p>}
                  </div>
                  <button type="button" disabled={!!progress} className="grid h-9 w-9 place-items-center rounded-full text-muted hover:bg-fg/[0.06] hover:text-ink" aria-label={`Remove ${item.title}`} onClick={() => removeItem(item.productId)}><Trash2 size={16} /></button>
                  <div className="col-span-3 flex items-center justify-between gap-3 sm:col-span-2 sm:col-start-2">
                    <div className="flex items-center rounded-full border border-line-strong">
                      <button type="button" aria-label={`One fewer ${item.title}`} disabled={!!progress || item.quantity === 1} className="grid h-9 w-9 place-items-center text-muted hover:text-ink disabled:opacity-35" onClick={() => updateItem(item.productId, { quantity: item.quantity - 1 })}><Minus size={14} /></button>
                      <span className="mono w-8 text-center text-sm" aria-live="polite">{item.quantity}</span>
                      <button type="button" aria-label={`One more ${item.title}`} disabled={!!progress || item.quantity >= MAX_QUANTITY} className="grid h-9 w-9 place-items-center text-muted hover:text-ink disabled:opacity-35" onClick={() => updateItem(item.productId, { quantity: item.quantity + 1 })}><Plus size={14} /></button>
                    </div>
                    <span className="mono text-sm">{price === null ? "Price after review" : `${item.custom ? "~" : ""}${inr(price)}`}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="delivery" className="grid gap-5 rounded-[24px] border border-line-strong bg-surface p-5 sm:p-7">
          <h2 id="delivery" className="h3">Contact and delivery</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="name" label="Full name" autoComplete="name" minLength={2} maxLength={100} />
            <Field name="phone" label="Phone or WhatsApp" type="tel" autoComplete="tel" minLength={8} maxLength={18} />
            <Field name="email" label="Email" type="email" autoComplete="email" maxLength={254} optional />
            <Field name="pin" label="PIN code" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} />
          </div>
          <Field name="street" label="Street address" autoComplete="street-address" minLength={5} maxLength={300} />
          <Field name="city" label="City and state" autoComplete="address-level2" minLength={2} maxLength={100} />
          <div className="field"><label htmlFor="cart-notes">Order notes <span className="text-muted">(optional)</span></label><textarea name="notes" id="cart-notes" className="input !min-h-[90px]" maxLength={1000} placeholder="Delivery instructions, a deadline, or anything we should know about the print." /></div>
        </section>
      </div>

      <aside className="grid gap-5 rounded-[24px] border border-line-strong bg-surface p-6 sm:p-8 lg:sticky lg:top-28 lg:col-span-5">
        <h2 className="h3">Order summary</h2>
        <dl className="grid gap-3 text-sm">
          <div className="flex justify-between gap-3"><dt className="text-muted">{manual ? "Priced items" : hasCustom ? "Estimated subtotal" : "Subtotal"}</dt><dd className="mono">{manual && !subtotal ? "After review" : inr(subtotal)}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-muted">Shipping</dt><dd>{shipping === null ? "Confirmed after review" : shipping ? inr(shipping) : "Free"}</dd></div>
          {shipping !== null && <div className="flex justify-between gap-3 border-t border-line pt-4"><dt>Total</dt><dd className="mono text-xl">{inr(subtotal + shipping)}</dd></div>}
        </dl>
        <p className="border-t border-line pt-4 text-sm text-muted">We’ll contact you to confirm the order and arrange payment.</p>
        {error && <p className="error" role="alert">{error}</p>}
        {progress ? <PrintingButton label={progress} sent={sent} /> : <button type="submit" className="btn btn-primary w-full">Place order <Arrow /></button>}
        <Link href="/quote" className="link mx-auto text-sm">Add another print</Link>
      </aside>
    </form>
  );
}

function PrintingButton({ label, sent }: { label: string; sent: { loaded: number; total: number } | null }) {
  const percent = sent?.total ? Math.min(100, Math.round((sent.loaded / sent.total) * 100)) : 0;
  const saving = label.startsWith("Saving");
  const text = saving ? "Saving order…" : sent ? `Printing ${percent}%` : "Heating up…";
  const mb = (bytes: number) => (bytes / 1_048_576).toFixed(bytes < 10_485_760 ? 1 : 0);
  return (
    <div className="grid gap-3 pt-2">
      <button type="submit" disabled aria-busy="true" className="btn btn-primary print-btn w-full" style={{ "--p": saving ? 100 : percent } as React.CSSProperties}>
        <span className="print-btn__bed" aria-hidden="true"><span className="print-btn__fill" /></span>
        <span className="print-btn__label">{text}</span>
        <span className="print-btn__label print-btn__label--on" aria-hidden="true">{text}</span>
        <span className="print-btn__gantry" aria-hidden="true"><span className="print-btn__nozzle"><Nozzle /></span></span>
      </button>
      <p className="flex justify-between gap-3 text-sm text-muted" role="status">
        <span className="min-w-0 truncate">{label}</span>
        {sent && !saving && <span className="mono shrink-0 text-xs">{mb(sent.loaded)} / {mb(sent.total)} MB</span>}
      </p>
    </div>
  );
}

/** Hotend: heat sink, heater block and a glowing brass tip, drawn tip-down so (11, 26) sits on the newest layer. */
function Nozzle() {
  return (
    <svg width="22" height="26" viewBox="0 0 22 26">
      <rect x="4" y="0" width="14" height="2.2" rx="1" fill="#8d9098" />
      <rect x="4" y="3.4" width="14" height="2.2" rx="1" fill="#8d9098" />
      <rect x="4" y="6.8" width="14" height="2.2" rx="1" fill="#8d9098" />
      <rect x="9.5" y="9" width="3" height="3" fill="#6d7078" />
      <rect x="2" y="12" width="18" height="6.5" rx="1.5" fill="#c9ccd3" />
      <rect x="2" y="16.6" width="18" height="1.9" rx=".9" fill="#a3a6ae" />
      <path d="M7 18.5h8l-2.6 5.6h-2.8z" fill="#d9a441" />
      <circle className="print-btn__tip" cx="11" cy="24.8" r="1.6" fill="#ffb27a" />
    </svg>
  );
}

function Field({ name, label, optional, ...input }: React.InputHTMLAttributes<HTMLInputElement> & { name: string; label: string; optional?: boolean }) {
  return <div className="field"><label htmlFor={`cart-${name}`}>{label} {optional && <span className="text-muted">(optional)</span>}</label><input {...input} id={`cart-${name}`} name={name} className="input" required={!optional} /></div>;
}
