"use client";

import emailjs from "@emailjs/browser";
import { getSupabase } from "./supabase";

// Sending an order or an enquiry: a row in the Supabase `orders` table (the ERP reads it) and, when configured, an
// EmailJS notification. Extracted from the old Order.tsx so the quote page and the contact form share one path.

const EMAILJS = {
  service: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID ?? "",
  template: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID ?? "",
  key: process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY ?? "",
};
const NOTIFY_TO = process.env.NEXT_PUBLIC_ORDERS_EMAIL ?? "rehaanrafael.john@gmail.com";

export interface OrderRow {
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  delivery_address: string | null;
  order_mode: "upload" | "custom_design" | "cart" | "enquiry";
  type: "website_order"; // the ERP's existing value; order_mode tells an enquiry from an order
  item_description: string;
  quoted_price: number | null;
  notes: string;
  filament_grams?: number;
  print_hours?: number;
}

/**
 * Records the order and sends the notification. Resolves true only when at least one of the two really went out,
 * so the page shows its confirmation only after a real send.
 */
export async function sendOrder(row: OrderRow, summary: Record<string, unknown>, subject: string): Promise<boolean> {
  let stored = false;
  let mailed = false;

  try {
    const { error } = await getSupabase().from("orders").insert([row]);
    if (error) console.error("orders insert failed:", error.message);
    else stored = true;
  } catch (e) {
    console.error("orders insert failed:", e);
  }

  if (EMAILJS.service && EMAILJS.template && EMAILJS.key) {
    try {
      await emailjs.send(
        EMAILJS.service,
        EMAILJS.template,
        {
          from_name: row.customer_name,
          phone: row.customer_phone,
          email: row.customer_email ?? "",
          message: JSON.stringify(summary, null, 2),
          projectType: subject,
          to_email: NOTIFY_TO,
        },
        { publicKey: EMAILJS.key },
      );
      mailed = true;
    } catch (e) {
      console.error("EmailJS send failed:", e);
    }
  }
  return stored || mailed;
}

export const PHONE_RE = /^[+()\d\s-]{8,18}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
