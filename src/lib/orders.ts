"use client";

import emailjs from "@emailjs/browser";

const EMAILJS = {
  service: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID ?? "",
  template: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID ?? "",
  key: process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY ?? "",
};
const NOTIFY_TO = process.env.NEXT_PUBLIC_ORDERS_EMAIL ?? "rehaanrafael.john@gmail.com";

/** Optional email notification, sent only after the server has saved the enquiry. */
export async function notifyEnquiry(contact: { name: string; phone: string; email: string }, summary: Record<string, unknown>, subject: string) {
  if (!EMAILJS.service || !EMAILJS.template || !EMAILJS.key) return;
  try {
    await emailjs.send(
      EMAILJS.service,
      EMAILJS.template,
      {
        from_name: contact.name,
        phone: contact.phone,
        email: contact.email,
        message: JSON.stringify(summary, null, 2),
        projectType: subject,
        to_email: NOTIFY_TO,
      },
      { publicKey: EMAILJS.key },
    );
  } catch (error) {
    console.error("Enquiry email notification failed:", error);
  }
}
