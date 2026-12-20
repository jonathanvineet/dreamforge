"use client";

import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { SERVICES } from "@/content/services";
import { whatsappLink } from "@/content/site";
import { EMAIL_RE, PHONE_RE, sendOrder } from "@/lib/orders";
import { Arrow } from "@/components/site/ui";

const TOPICS = [
  ...SERVICES.map((s) => ({ value: s.slug, label: s.name })),
  { value: "integrated", label: "A product that needs several of these" },
  { value: "training", label: "Training or a workshop" },
  { value: "unsure", label: "Not sure yet" },
];
const BUDGETS = ["Under ₹50,000", "₹50,000 to ₹2 lakh", "₹2 to ₹10 lakh", "Over ₹10 lakh", "Not sure"];

type Errors = Partial<Record<"name" | "email" | "phone" | "goal" | "consent", string>>;

export function ContactForm() {
  const params = useSearchParams();
  const initial = TOPICS.some((t) => t.value === params.get("service")) ? params.get("service")! : "unsure";
  const product = initial === "fabrication" ? params.get("product")?.trim().slice(0, 160) : undefined;
  const quantity = Number(params.get("quantity"));
  const initialGoal = product ? `I’d like a custom version or bulk order of ${product}${Number.isInteger(quantity) && quantity > 0 && quantity <= 500 ? ` (${quantity} requested)` : ""}. ` : "";
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [lastText, setLastText] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const next: Errors = {};
    if (v("name").length < 2) next.name = "Please enter your name.";
    if (!EMAIL_RE.test(v("email"))) next.email = "Please enter an email address we can reply to.";
    if (v("phone") && !PHONE_RE.test(v("phone"))) next.phone = "That doesn't look like a phone number.";
    if (v("goal").length < 20) next.goal = "A sentence or two, please: what should the result do?";
    if (!f.get("consent")) next.consent = "Please confirm we may contact you about this enquiry.";
    setErrors(next);
    if (Object.keys(next).length) {
      formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`)?.focus();
      return;
    }

    const topic = TOPICS.find((t) => t.value === v("topic"))?.label ?? "Not sure yet";
    const summary = {
      topic, organisation: v("org") || "—", goal: v("goal"), existing_tools: v("tools") || "—",
      budget: v("budget") || "—", target_date: v("date") || "—",
    };
    const text = [`Hi DreamForge, I'm ${v("name")}${v("org") ? ` from ${v("org")}` : ""}.`, `Topic: ${topic}`, v("goal"), v("budget") ? `Budget: ${v("budget")}` : "", v("date") ? `Target date: ${v("date")}` : ""].filter(Boolean).join("\n");
    setLastText(text);
    setState("sending");
    const ok = await sendOrder(
      {
        customer_name: v("name"), customer_phone: v("phone") || "—", customer_email: v("email"), delivery_address: "",
        order_mode: "enquiry", type: "website_order", item_description: `Project enquiry: ${topic}`, quoted_price: null,
        notes: Object.entries(summary).map(([k, val]) => `${k.replace("_", " ")}: ${val}`).join("\n"),
      },
      summary,
      `Project enquiry: ${topic}`,
    );
    setState(ok ? "sent" : "failed");
  };

  if (state === "sent") {
    return (
      <div className="card grid gap-5 p-8 sm:p-10" role="status">
        <CheckCircle2 className="text-ember" size={32} strokeWidth={1.5} />
        <p className="h2">Thank you. Your enquiry is with us.</p>
        <p className="body">We read every enquiry ourselves. Expect questions by email or WhatsApp, then a call to agree the scope before any proposal.</p>
      </div>
    );
  }

  const err = (k: keyof Errors) => errors[k] && <p id={`${k}-error`} className="error">{errors[k]}</p>;
  const aria = (k: keyof Errors) => ({ "aria-invalid": !!errors[k] || undefined, "aria-describedby": errors[k] ? `${k}-error` : undefined });

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="grid gap-7">
      <div className="grid gap-7 sm:grid-cols-2">
        <div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" className="input" autoComplete="name" {...aria("name")} />{err("name")}</div>
        <div className="field"><label htmlFor="org">Organisation <span className="text-faint">(optional)</span></label><input id="org" name="org" className="input" autoComplete="organization" /></div>
        <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" className="input" autoComplete="email" {...aria("email")} />{err("email")}</div>
        <div className="field"><label htmlFor="phone">Phone or WhatsApp <span className="text-faint">(optional)</span></label><input id="phone" name="phone" type="tel" className="input" autoComplete="tel" {...aria("phone")} />{err("phone")}</div>
      </div>

      <div className="field">
        <label htmlFor="topic">What is it about?</label>
        <select id="topic" name="topic" className="input" defaultValue={initial}>
          {TOPICS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
      </div>

      <div className="field">
        <label htmlFor="goal">What are you trying to achieve?</label>
        <textarea id="goal" name="goal" className="input" defaultValue={initialGoal} placeholder="Who will use it, what it should do, and what you use today." {...aria("goal")} />
        {err("goal")}
      </div>

      <div className="field">
        <label htmlFor="tools">Tools or systems you already use <span className="text-faint">(optional)</span></label>
        <input id="tools" name="tools" className="input" placeholder="Tally, Google Sheets, Zoho, an ESP32 board..." />
      </div>

      <fieldset className="field">
        <legend className="label mb-2">Budget <span className="font-normal text-faint">(optional)</span></legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {BUDGETS.map((b) => (
            <label key={b} className="contents">
              <input type="radio" name="budget" value={b} className="peer sr-only" />
              <span className="option text-[14px]">{b}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field sm:max-w-[50%]">
        <label htmlFor="date">Target date <span className="text-faint">(optional)</span></label>
        <input id="date" name="date" className="input" placeholder="e.g. before the March trade fair" />
        <p className="hint">A target helps us plan. It is not a delivery promise until the proposal is agreed.</p>
      </div>

      <div className="field">
        <label className="flex cursor-pointer items-start gap-3 text-[15px] font-normal text-muted">
          <input type="checkbox" name="consent" className="mt-1 h-5 w-5 shrink-0 accent-[#ff5b1f]" {...aria("consent")} />
          DreamForge may contact me about this enquiry. My details are used for nothing else.
        </label>
        {err("consent")}
        <p className="hint">Please don't send passwords or production credentials here. Files can follow by email once we reply.</p>
      </div>

      {state === "failed" && (
        <div className="rounded-[16px] border border-[#ff8a80]/40 bg-[#ff8a80]/[0.06] p-5 text-[15px] text-ink" role="alert">
          The form could not send just now. Your message is ready to go on WhatsApp instead:{" "}
          <a className="link text-ember" href={whatsappLink(lastText)} target="_blank" rel="noopener noreferrer">send it on WhatsApp</a>.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : <>Send the enquiry <Arrow /></>}
        </button>
        <p className="text-[13px] text-faint">Or write to us on WhatsApp, linked on the right.</p>
      </div>
    </form>
  );
}
