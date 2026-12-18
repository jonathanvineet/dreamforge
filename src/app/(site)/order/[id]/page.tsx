import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { CheckCircle2, Clock, Package } from "lucide-react";
import { inr, UUID_RE } from "@/lib/cart";
import { isDay, prettyDay } from "@/lib/schedule";
import { Arrow } from "@/components/site/ui";
import { CopyLink } from "./CopyLink";

// A customer's order summary, reached by the link shown after checkout. The order ID is a random UUID, so the link
// works as the key; the page still leaves out the phone number, email and street address.

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order summary", robots: { index: false, follow: false } };

const STATUS: Record<string, { label: string; note: string }> = {
  pending: { label: "Received", note: "We’re checking your order and will contact you to confirm the price and payment." },
  confirmed: { label: "Confirmed", note: "Your order is confirmed and queued for printing." },
  printing: { label: "Printing", note: "Your order is on the printer." },
  in_progress: { label: "In progress", note: "We’re working on your order." },
  ready: { label: "Ready", note: "Your order is printed and being packed." },
  shipped: { label: "Shipped", note: "Your order is on its way." },
  delivered: { label: "Delivered", note: "Your order has been delivered. Enjoy it." },
  completed: { label: "Completed", note: "This order is complete. Thanks for printing with us." },
  cancelled: { label: "Cancelled", note: "This order was cancelled. Get in touch if that’s unexpected." },
};

async function loadOrder(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Order lookup is not configured.");
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.from("orders").select("*").eq("id", id).eq("type", "website_order").maybeSingle();
  if (error) throw error;
  return data as Record<string, unknown> | null;
}

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  let order: Record<string, unknown> | null;
  try {
    order = await loadOrder(id.toLowerCase());
  } catch (error) {
    // Logged on the host (Vercel → Logs) with the real reason; the customer sees a calm page instead of a crash.
    console.error(`Order page ${id}: could not load the order`, error);
    return (
      <section className="bg-ground pb-[var(--rhythm)] pt-28 sm:pt-32 lg:pt-36" aria-labelledby="order-title">
        <div className="wrap grid max-w-4xl gap-4">
          <p className="mono text-sm text-muted">Order #{id.slice(0, 8).toUpperCase()}</p>
          <h1 id="order-title" className="h2">We couldn’t load this order right now</h1>
          <p className="text-muted">Your order is safe with us. Try again in a minute, or message us on WhatsApp with the order number above.</p>
          <div className="flex flex-wrap gap-3"><Link href="/contact" className="btn btn-primary">Contact us <Arrow /></Link></div>
        </div>
      </section>
    );
  }
  if (!order) notFound();

  const status = String(order.status ?? "pending").toLowerCase();
  const state = STATUS[status] ?? { label: status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()), note: "We’ll keep you posted on your order." };
  const lines = String(order.item_description ?? "").split("\n").map((line) => line.replace(/\s*\[[0-9a-f-]{36}\]\s*$/i, "").trim()).filter(Boolean);
  const items = lines.map((line) => {
    const match = line.match(/^(\d+)\s*×\s*(.+?)(?:\s*\((.+)\))?$/);
    return match ? { qty: Number(match[1]), title: match[2], details: match[3] ?? "" } : { qty: 1, title: line, details: "" };
  });
  const price = Number(order.quoted_price ?? 0);
  const placedAt = typeof order.created_at === "string" ? new Date(order.created_at) : null;
  const firstName = String(order.customer_name ?? "").trim().split(/\s+/)[0];
  const pin = String(order.delivery_address ?? "").match(/PIN (\d{6})/)?.[1];
  const reference = id.slice(0, 8).toUpperCase();
  const done = ["delivered", "completed"].includes(status);
  const dates = [isDay(order.due_date) && `Need it by ${prettyDay(order.due_date)}`, isDay(order.earliest_date) && `Deliver no earlier than ${prettyDay(order.earliest_date)}`].filter(Boolean).join(" · ");

  return (
    <section className="bg-ground pb-[var(--rhythm)] pt-28 sm:pt-32 lg:pt-36" aria-labelledby="order-title">
      <div className="wrap grid max-w-4xl gap-6">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="grid gap-2">
            <p className="mono text-sm text-muted">Order #{reference}</p>
            <h1 id="order-title" className="h2">{firstName ? `${firstName}’s order` : "Your order"}</h1>
            {placedAt && !Number.isNaN(placedAt.valueOf()) && (
              <p className="text-muted">Placed {placedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}</p>
            )}
          </div>
          <CopyLink />
        </header>

        <div className="flex items-start gap-4 rounded-[22px] border border-line-strong bg-surface p-5 sm:p-6">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ember-soft text-ember">{done ? <CheckCircle2 size={19} /> : <Clock size={19} />}</span>
          <div className="grid gap-1"><p className="font-medium">{state.label}</p><p className="text-sm text-muted">{state.note}</p>{dates && !done && <p className="text-sm">{dates}</p>}</div>
        </div>

        <section aria-labelledby="order-items" className="rounded-[22px] border border-line-strong bg-surface p-5 sm:p-6">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 id="order-items" className="text-lg font-medium">Items</h2>
            <span className="text-xs text-muted">{items.length} {items.length === 1 ? "item" : "items"}</span>
          </div>
          <ul className="divide-y divide-line">
            {items.map((item, index) => (
              <li key={index} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0">
                <span className="grid h-10 w-10 place-items-center rounded-lg border border-line bg-ground text-ember"><Package size={17} /></span>
                <div className="min-w-0"><p className="truncate text-sm font-medium">{item.title}</p>{item.details && <p className="truncate text-xs text-muted">{item.details}</p>}</div>
                <span className="mono text-sm text-muted">× {item.qty}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between gap-3 border-t border-line pt-4 text-sm">
            <span className="text-muted">Total</span>
            <span className="mono">{price > 0 ? inr(price) : "Confirmed after review"}</span>
          </div>
        </section>

        <p className="text-sm text-muted">{pin ? `Delivering to PIN ${pin}. ` : ""}We’ll call or WhatsApp you to confirm the details. Nothing is charged until you agree to the final price.</p>

        <div className="flex flex-wrap gap-3">
          <Link href="/shop" className="btn btn-primary">Continue shopping <Arrow /></Link>
          <Link href="/contact" className="btn btn-ghost">Contact us</Link>
        </div>
      </div>
    </section>
  );
}
