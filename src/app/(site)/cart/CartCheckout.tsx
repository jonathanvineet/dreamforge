"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Box, Check, CheckCircle2, Copy, ExternalLink, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { inr } from "@/components/site/CartDrawer";
import { formatMobile, PHONE_HINT } from "@/lib/phone";
import { Arrow } from "@/components/site/ui";
import { cartLinePrice, cartPrintDetails, cartUpload, MAX_QUANTITY, MODEL_BUCKET, shopShipping, UUID_RE, type CartItem } from "@/lib/cart";
import { getCartFile } from "@/lib/cartFiles";
import { uploadToSignedUrlWithProgress } from "@/lib/supabase";
import { cartHours } from "@/lib/schedule";
import { DeliveryDates } from "./DeliveryDates";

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
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const hasCustom = items.some((item) => item.custom);
  const manual = items.some((item) => cartLinePrice(item) === null);
  const shipping = hasCustom ? null : shopShipping(subtotal);
  const printHours = cartHours(items.map((item) => ({ quantity: item.quantity, hours: item.custom?.kind === "model" ? item.custom.estimateHours : null })));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !items.length) return;
    pending.current = true;
    setError("");
    setProgress("Preparing your order…");
    const orderItems = items;
    const cartLines = items.map(({ productId, quantity, filamentColor, specialColorNote, layerHeight, postFinish, custom }) => ({ productId, quantity, filamentColor, specialColorNote, layerHeight, postFinish, custom }));
    const contact = Object.fromEntries(new FormData(event.currentTarget));
    const phone = formatMobile(String(contact.phone ?? ""));
    if (!phone) {  // checked here first, so nothing is uploaded for an order that can't reach the customer
      pending.current = false;
      setProgress("");
      setError(PHONE_HINT);
      (event.currentTarget.elements.namedItem("phone") as HTMLInputElement | null)?.focus();
      return;
    }
    contact.phone = phone;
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
          const expected = item ? cartUpload(item) : null;
          if (!item || !file || !expected || expected.bytes !== file.size) {
            throw new Error(`The ${item?.custom?.kind === "design" ? "photo" : "file"} for ${item?.title ?? "a custom print"} is missing. Remove that item and add it again.`);
          }
          return { upload, item, file };
        }));
        const total = queued.reduce((sum, { file }) => sum + file.size, 0);
        let done = 0;
        for (const [index, { upload, item, file }] of queued.entries()) {
          const what = item.custom?.kind === "design" ? "your reference photo" : item.title;
          setProgress(queued.length > 1 ? `Uploading ${what} (${index + 1} of ${queued.length})` : `Uploading ${what}`);
          setSent({ loaded: done, total });
          for (let attempt = 1; ; attempt++) {  // a dropped connection on a phone shouldn't cost the customer the order
            try {
              await uploadToSignedUrlWithProgress(MODEL_BUCKET, upload.path, upload.token, file, (loaded) => setSent({ loaded: done + loaded, total }));
              break;
            } catch (cause) {
              if (cause instanceof Error && /\(409\)/.test(cause.message)) break; // an earlier try got through (the server checks its size)
              if (attempt >= 3) throw new Error(`Couldn’t upload ${what}. Your cart is saved, so you can try again.`);
              setProgress(`Connection dropped, trying again (${attempt + 1} of 3)…`);
              await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
              setProgress(queued.length > 1 ? `Uploading ${what} (${index + 1} of ${queued.length})` : `Uploading ${what}`);
            }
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
      setPlaced({ id, items: orderItems, contact: contact as Record<string, string>, subtotal, priced: !orderItems.some((item) => cartLinePrice(item) === null) });
      window.scrollTo({ top: 0, behavior: "smooth" });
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

  if (placed) return <OrderPlaced order={placed} />;

  if (!ready) return <><CartHeading /><p className="text-muted" role="status">Loading your cart…</p></>;
  if (!items.length) return (
    <div className="grid min-h-[52vh] place-items-center rounded-[28px] border border-line-strong bg-surface px-6 py-16 text-center">
      <div className="grid max-w-md justify-items-center gap-5">
        <span className="grid h-14 w-14 place-items-center rounded-2xl border border-line-strong bg-ground text-ember"><ShoppingBag size={24} /></span>
        <div className="grid gap-3">
          <h1 id="cart-title" className="h2">Your cart is empty</h1>
          <p className="text-muted">Pick something from the shop, or upload your own model for an instant price.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/shop" className="btn btn-primary">Browse the shop <Arrow /></Link>
          <Link href="/quote" className="btn btn-ghost">Upload a model</Link>
        </div>
      </div>
    </div>
  );

  return (
    <><CartHeading />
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
                    <p className="text-sm text-muted">{item.custom?.kind === "model" ? ["Custom print", !item.custom.team?.includes("infill") && `${item.custom.infill}% infill`, !item.custom.team?.includes("layer") && item.layerHeight].filter(Boolean).join(" · ") : item.custom?.kind === "design" ? `Design and print${item.custom.photo ? " · with photo" : ""}` : item.category}</p>
                    <p className="text-sm text-muted">{cartPrintDetails(item)}</p>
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
          <div className="grid gap-1"><h2 id="delivery" className="h3">Contact details</h2><p className="text-sm text-muted">We only need your name and number. We’ll confirm delivery when we call.</p></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="name" label="Full name" autoComplete="name" minLength={2} maxLength={100} />
            <Field name="phone" label="WhatsApp number" type="tel" inputMode="tel" autoComplete="tel" maxLength={18} placeholder="98765 43210" title={PHONE_HINT} />
            <Field name="email" label="Email" type="email" autoComplete="email" maxLength={254} optional />
            <Field name="pin" label="PIN code" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} optional />
          </div>
          <Field name="street" label="Delivery address" autoComplete="street-address" maxLength={300} optional placeholder="Or share it when we call" />
          <div className="field"><label htmlFor="cart-notes">Order notes <span className="text-muted">(optional)</span></label><textarea name="notes" id="cart-notes" className="input !min-h-[90px]" maxLength={1000} placeholder="Delivery instructions, a deadline, or anything we should know about the print." /></div>
        </section>

        <DeliveryDates hours={printHours} disabled={!!progress} />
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
    </form></>
  );
}

function CartHeading() {
  return (
    <div className="mb-9 grid gap-4">
      <h1 id="cart-title" className="h1">Your cart</h1>
      <p className="lead">Review your prints and tell us where to deliver them.</p>
    </div>
  );
}

interface PlacedOrder { id: string; items: CartItem[]; contact: Record<string, string>; subtotal: number; priced: boolean }

function OrderPlaced({ order }: { order: PlacedOrder }) {
  const [copied, setCopied] = useState(false);
  const { contact, items } = order;
  const firstName = contact.name?.trim().split(/\s+/)[0];
  const reference = order.id.slice(0, 8).toUpperCase();
  const reviewed = items.some((item) => item.custom);
  const shown = items.slice(0, 4);
  const hidden = items.length - shown.length;
  const steps = [
    reviewed ? "We check your model and confirm the final price." : "We confirm stock, colour and delivery to your PIN.",
    `We call or WhatsApp you on ${contact.phone} to arrange payment.`,
    contact.pin ? `We print it and ship to ${contact.pin}.` : "We print it and confirm delivery with you.",
  ];
  const summaryPath = `/order/${order.id}`;

  async function copy() {
    try { await navigator.clipboard.writeText(new URL(summaryPath, window.location.origin).href); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* Clipboard blocked; the link is still on the page. */ }
  }

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="grid gap-2">
          <p className="flex items-center gap-2 text-sm font-medium text-ember"><CheckCircle2 size={17} /> Order placed</p>
          <h1 id="cart-title" className="h2">{firstName ? `Thanks, ${firstName}.` : "Thank you."}</h1>
          <p className="text-muted">We’ve received your order. Nothing is charged until you confirm the final price with us.</p>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-line-strong bg-surface px-5 py-3">
          <div><p className="text-xs text-muted">Order reference</p><p className="mono text-lg tracking-wide text-ink">#{reference}</p></div>
          <button type="button" onClick={copy} className="flex items-center gap-1.5 rounded-full border border-line-strong px-3 py-1.5 text-xs text-muted hover:text-ink" aria-label="Copy link to the order summary">
            {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? "Link copied" : "Copy link"}
          </button>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <section aria-labelledby="placed-items" className="flex flex-col rounded-[22px] border border-line-strong bg-surface p-5 sm:p-6">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="placed-items" className="text-lg font-medium">Your order</h2>
            <span className="text-xs text-muted">{items.length} {items.length === 1 ? "item" : "items"}</span>
          </div>
          <ul className="grid gap-3">
            {shown.map((item) => {
              const price = cartLinePrice(item);
              return (
                <li key={item.productId} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-lg border border-line bg-ground text-ember">{item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : <Box size={17} />}</div>
                  <div className="min-w-0"><p className="truncate text-sm font-medium">{item.title}</p><p className="truncate text-xs text-muted">Qty {item.quantity} · {item.filamentColor === "as_shown" ? "As pictured" : `${item.filamentColor === "special" ? "Custom colour" : item.filamentColor} · ${item.layerHeight}`}</p></div>
                  <span className="mono text-sm">{price === null ? "Review" : `${item.custom ? "~" : ""}${inr(price)}`}</span>
                </li>
              );
            })}
          </ul>
          {hidden > 0 && <p className="mt-3 text-xs text-muted">+ {hidden} more {hidden === 1 ? "item" : "items"}</p>}
          <div className="mt-auto flex justify-between gap-3 border-t border-line pt-4 text-sm">
            <span className="text-muted">{order.priced ? (reviewed ? "Estimated subtotal" : "Subtotal") : "Priced items"}</span>
            <span className="mono">{order.subtotal ? inr(order.subtotal) : "After review"}</span>
          </div>
        </section>

        <section aria-labelledby="placed-delivery" className="grid content-start gap-4 rounded-[22px] border border-line-strong bg-surface p-5 sm:p-6">
          <h2 id="placed-delivery" className="text-lg font-medium">Delivery</h2>
          <dl className="grid gap-4 text-sm">
            <div className="grid gap-1"><dt className="text-xs text-muted">Contact</dt><dd>{contact.name} · {contact.phone}{contact.email ? <span className="block break-all text-muted">{contact.email}</span> : null}</dd></div>
            <div className="grid gap-1"><dt className="text-xs text-muted">Address</dt><dd className="line-clamp-3 break-words">{[contact.street, contact.pin].filter(Boolean).join(" – ") || <span className="text-muted">We’ll confirm it when we call.</span>}</dd></div>
            {contact.notes?.trim() && <div className="grid gap-1"><dt className="text-xs text-muted">Notes</dt><dd className="line-clamp-2 break-words">{contact.notes}</dd></div>}
          </dl>
        </section>

        <section aria-labelledby="placed-next" className="grid content-start gap-4 rounded-[22px] border border-line-strong bg-surface p-5 sm:p-6 md:col-span-2 lg:col-span-1">
          <h2 id="placed-next" className="text-lg font-medium">What happens next</h2>
          <ol className="grid gap-3.5">
            {steps.map((step, index) => (
              <li key={step} className="grid grid-cols-[24px_minmax(0,1fr)] items-start gap-3 text-sm">
                <span className="mono grid h-6 w-6 place-items-center rounded-full border border-line-strong text-[11px] text-ember">{index + 1}</span>
                <p className="pt-0.5 leading-snug text-muted">{step}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href={summaryPath} className="btn btn-primary">View order summary <ExternalLink size={16} /></Link>
        <Link href="/shop" className="btn btn-ghost">Continue shopping</Link>
        <Link href="/quote" className="btn btn-ghost">Start another print</Link>
      </div>
    </div>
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
