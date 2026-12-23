"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, Star } from "lucide-react";
import { SERVICES } from "@/content/services";
import { whatsappLink } from "@/content/site";
import { FEEDBACK_MAX, FEEDBACK_MIN } from "@/lib/feedback";
import { notifyEnquiry } from "@/lib/orders";
import { Dropdown } from "@/components/site/Dropdown";
import { Arrow } from "@/components/site/ui";

const DotModules = dynamic(() => import("@/components/site/BriefBuild").then((m) => m.DotModules), { ssr: false });

type Errors = Partial<Record<"rating" | "message" | "name" | "email", string>>;
const WORDS = ["", "Poor", "Not great", "Fine", "Good", "Excellent"];
const SERVICE_OPTIONS = SERVICES.map((s) => ({ value: s.slug, label: s.name }));

/** `intro` is the page heading. The star beside the form fills in with the rating. */
export function FeedbackForm({ intro }: { intro: ReactNode }) {
  const asked = Number(useSearchParams().get("rating"));
  const [rating, setRating] = useState(Number.isInteger(asked) && asked >= 1 && asked <= 5 ? asked : 0);
  const [service, setService] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [failed, setFailed] = useState<{ why: string; text: string } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const attempt = useRef<{ id: string; signature: string } | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state === "sending") return;
    const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? "").trim();
    const next: Errors = {};
    if (!rating) next.rating = "Please choose a rating.";
    if (v("message").length < FEEDBACK_MIN) next.message = "Please tell us a little about how it went.";
    if (v("name").length < 2) next.name = "Please enter your name.";
    if (v("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))) next.email = "That email address doesn't look right.";
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) { form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return; }

    const answers = { rating, service, message: v("message"), name: v("name"), organisation: v("organisation"), email: v("email"), mayPublish: f.get("mayPublish") === "on" };
    const signature = JSON.stringify(answers);
    if (attempt.current?.signature !== signature) attempt.current = { id: crypto.randomUUID(), signature };
    const { id } = attempt.current;
    setState("sending"); setFailed(null);
    try {
      const response = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...answers }) });
      const result = await response.json();
      if (!response.ok || result.saved !== true) throw new Error(result.error || "Your feedback could not be saved.");
      if (!result.duplicate) void notifyEnquiry({ name: answers.name, phone: "", email: answers.email }, answers, `Website feedback: ${rating} out of 5`);
      setState("sent");
    } catch (error) {
      setFailed({ why: error instanceof Error ? error.message : "Your feedback could not be saved.", text: `Hi DreamForge, my feedback (${rating} out of 5): ${answers.message}\n${answers.name}` });
      setState("idle");
    }
  };

  const star = useMemo(() => [{ id: "rating", label: WORDS[rating], shape: `rating:${rating}` }], [rating]);
  const layout = (main: ReactNode) => (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      <div className="h-[40svh] min-h-[300px] lg:sticky lg:top-24 lg:order-last lg:col-span-5 lg:h-[calc(100svh-8rem)] lg:max-h-[720px]">
        <DotModules modules={star} sent={state === "sent"} />
      </div>
      <div className="relative z-[1] grid content-start gap-10 lg:col-span-7">{intro}{main}</div>
    </div>
  );

  if (state === "sent") {
    return layout(
      <div className="card grid gap-5 p-8 sm:p-10" role="status">
        <CheckCircle2 className="text-ember" size={32} strokeWidth={1.5} />
        <p className="h2">Thank you. We’ve got it.</p>
        <p className="body">The team will read it. If you left an email address, we may write back.</p>
        <Link href="/" className="btn btn-ghost w-fit">Back to the home page</Link>
      </div>
    );
  }

  const err = (k: keyof Errors) => errors[k] && <p id={`${k}-error`} className="error">{errors[k]}</p>;
  const aria = (k: keyof Errors) => ({ "aria-invalid": !!errors[k] || undefined, "aria-describedby": errors[k] ? `${k}-error` : undefined });

  return layout(
    <form ref={form} onSubmit={submit} noValidate className="grid gap-6 rounded-[22px] border border-line-strong bg-surface p-5 sm:p-7">
      <fieldset className="grid gap-3" aria-describedby={errors.rating ? "rating-error" : undefined}>
        <legend className="mb-3 text-[14px] font-medium text-ink">Your rating</legend>
        <div className="flex flex-wrap items-center gap-4">
          <div className="rate">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className={n <= rating ? "is-on" : ""}>
                <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={`${n} out of 5, ${WORDS[n]}`} />
                <Star size={34} strokeWidth={1.4} aria-hidden="true" />
              </label>
            ))}
          </div>
          <span className="text-[15px] text-muted" aria-hidden="true">{WORDS[rating]}</span>
        </div>
        {err("rating")}
      </fieldset>
      <div className="field"><label htmlFor="service">What did we do for you? <span className="text-faint">(optional)</span></label><Dropdown id="service" name="service" clearable placeholder="Choose a service" options={SERVICE_OPTIONS} value={service} onChange={setService} /></div>
      <div className="field"><label htmlFor="message">How did it go?</label><textarea id="message" name="message" className="input" maxLength={FEEDBACK_MAX} placeholder="What went well, and what could have been better?" {...aria("message")} />{err("message")}</div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" className="input" autoComplete="name" maxLength={100} {...aria("name")} />{err("name")}</div>
        <div className="field"><label htmlFor="organisation">Organisation <span className="text-faint">(optional)</span></label><input id="organisation" name="organisation" className="input" autoComplete="organization" maxLength={150} /></div>
      </div>
      <div className="field"><label htmlFor="email">Email <span className="text-faint">(optional, only if you’d like a reply)</span></label><input id="email" name="email" type="email" className="input" autoComplete="email" maxLength={254} {...aria("email")} />{err("email")}</div>
      <label className="flex cursor-pointer items-start gap-3 text-[15px] text-muted">
        <input type="checkbox" name="mayPublish" className="mt-1 h-5 w-5 shrink-0 accent-[#ff5b1f]" />
        DreamForge may show this on its website with my name and organisation. My email is never shown.
      </label>
      {failed && (
        <div className="rounded-[16px] border border-[#ff8a80]/40 bg-[#ff8a80]/[0.06] p-5 text-[15px] text-ink" role="alert">
          {failed.why} You can try again or <a className="link text-ember" href={whatsappLink(failed.text)} target="_blank" rel="noopener noreferrer">send it on WhatsApp</a>.
        </div>
      )}
      <button type="submit" className="btn btn-primary w-fit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : <>Send feedback <Arrow /></>}</button>
    </form>
  );
}
