"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { CheckCircle2, X } from "lucide-react";
import { whatsappLink } from "@/content/site";
import { notifyEnquiry } from "@/lib/orders";
import { ENQUIRY_BUDGETS, ENQUIRY_EMAIL_RE, ENQUIRY_PHONE_RE, ENQUIRY_PROJECTS, ENQUIRY_STAGES, ENQUIRY_TOPICS, PROJECT_JOIN, enquiryNotes, projectsOf } from "@/lib/enquiries";
import { Arrow } from "@/components/site/ui";

const SoftwareBuild = dynamic(() => import("@/components/site/SoftwareBuild"), { ssr: false, loading: () => <div className="bld"><div className="bld-stage" /><p className="bld-caption" /></div> });

type Errors = Partial<Record<"name" | "email" | "phone" | "goal" | "consent", string>>;

/* `contact` is the WhatsApp and email cards; a software brief gets its live workbench above them. */
export function ContactForm({ contact: contactCards }: { contact: ReactNode }) {
  const params = useSearchParams();
  const initial = ENQUIRY_TOPICS.some((t) => t.value === params.get("service")) ? params.get("service")! : "unsure";
  const product = initial === "fabrication" ? params.get("product")?.trim().slice(0, 160) : undefined;
  const quantity = Number(params.get("quantity"));
  const initialGoal = product ? `I’d like a custom version or bulk order of ${product}${Number.isInteger(quantity) && quantity > 0 && quantity <= 500 ? ` (${quantity} requested)` : ""}. ` : "";
  const [topic, setTopic] = useState(initial);
  const [projectType, setProjectType] = useState(product ? "Bulk products or gifts" : "");
  const [extras, setExtras] = useState({ stage: "", budget: "", date: "", tools: "", goal: initialGoal });
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [lastText, setLastText] = useState("");
  const [submitError, setSubmitError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const pending = useRef(false);
  const attempt = useRef<{ id: string; signature: string } | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending.current) return;
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const next: Errors = {};
    if (v("name").length < 2) next.name = "Please enter your name.";
    if (!ENQUIRY_EMAIL_RE.test(v("email"))) next.email = "Please enter an email address we can reply to.";
    if (v("phone") && !ENQUIRY_PHONE_RE.test(v("phone"))) next.phone = "That doesn't look like a phone number.";
    if (!v("project") && v("goal").length < 20) next.goal = "Choose a project type above or tell us a little about what you need.";
    if (!f.get("consent")) next.consent = "Please confirm we may contact you about this enquiry.";
    setErrors(next);
    if (Object.keys(next).length) {
      formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`)?.focus();
      return;
    }

    const summary = { topic: v("topic"), project: v("project"), stage: v("stage"), organisation: v("org"), goal: v("goal"), tools: v("tools"), budget: v("budget"), date: v("date") };
    const contact = { name: v("name"), phone: v("phone"), email: v("email") };
    const label = ENQUIRY_TOPICS.find((entry) => entry.value === summary.topic)?.label ?? "Not sure yet";
    const payload = { ...contact, ...summary, consent: true };
    const signature = JSON.stringify(payload);
    if (attempt.current?.signature !== signature) attempt.current = { id: crypto.randomUUID(), signature };
    const id = attempt.current.id;
    setLastText(`Hi DreamForge, I'm ${contact.name}.\n${enquiryNotes(summary)}`);
    pending.current = true;
    setState("sending");
    setSubmitError("");
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...payload }),
      });
      const result = await response.json();
      if (!response.ok || result.saved !== true || result.id !== id) throw new Error(result.error || "Your enquiry could not be confirmed.");
      if (!result.duplicate) void notifyEnquiry(contact, { ...summary, topic: label, reference: id }, `Project enquiry: ${label}`);
      setState("sent");
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Please try again.");
      setState("failed");
    } finally {
      pending.current = false;
    }
  };

  const track = (e: React.FormEvent<HTMLFormElement>) => {
    const { name, value } = e.target as HTMLInputElement;
    if (name in extras) setExtras((current) => ({ ...current, [name]: value }));
  };

  const software = topic === "software";
  const picked = projectsOf(projectType);
  // phones: the workbench sits above the form and the cards below it; desktop: both share the sticky right column
  const layout = (main: ReactNode) => (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-16">
      <div className="min-w-0 lg:col-span-7">{main}</div>
      <aside className={`contents lg:sticky lg:top-28 lg:grid lg:content-start lg:gap-4 lg:self-start ${software ? "lg:col-span-5 lg:col-start-8" : "lg:col-span-4 lg:col-start-9"}`}>
        {software && <div className="order-first min-w-0 lg:order-none"><SoftwareBuild brief={{ projects: projectType, ...extras }} sent={state === "sent"} /></div>}
        <div className="grid min-w-0 content-start gap-4">{contactCards}</div>
      </aside>
    </div>
  );

  if (state === "sent") {
    return layout(
      <div className="card grid gap-5 p-8 sm:p-10" role="status">
        <CheckCircle2 className="text-ember" size={32} strokeWidth={1.5} />
        <p className="h2">Thank you. Your enquiry is with us.</p>
        <p className="body">We’ll review your project details and get in touch by email or WhatsApp.</p>
        <p className="text-sm text-muted break-all">Enquiry reference <span className="mono text-ink">{attempt.current?.id.slice(0, 8).toUpperCase()}</span></p>
      </div>
    );
  }

  const err = (k: keyof Errors) => errors[k] && <p id={`${k}-error`} className="error">{errors[k]}</p>;
  const aria = (k: keyof Errors) => ({ "aria-invalid": !!errors[k] || undefined, "aria-describedby": errors[k] ? `${k}-error` : undefined });

  return layout(
    <form ref={formRef} onSubmit={submit} onChange={track} noValidate className="grid gap-7">
      <fieldset className="grid gap-5 rounded-[22px] border border-line-strong bg-surface p-5 sm:p-7">
        <legend className="sr-only">About your project</legend>
        <h2 className="h3">About your project</h2>
        <div className="field">
          <label htmlFor="topic">Which service do you need?</label>
          <select id="topic" name="topic" className="input" value={topic} onChange={(event) => { setTopic(event.target.value); setProjectType(""); }}>
            {ENQUIRY_TOPICS.map((entry) => <option key={entry.value} value={entry.value}>{entry.label}</option>)}
          </select>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {software ? (
            <div className="field content-start">
              <label htmlFor="project">What do you need? <span className="text-faint">(add as many as you like)</span></label>
              <input type="hidden" name="project" value={projectType} />
              <select id="project" className="input" value="" disabled={picked.length === ENQUIRY_PROJECTS.software.length} onChange={(event) => { if (event.target.value) setProjectType([...picked, event.target.value].join(PROJECT_JOIN)); }}>
                <option value="">{picked.length ? "Add another" : "Choose a project type"}</option>
                {ENQUIRY_PROJECTS.software.filter((option) => !picked.includes(option)).map((option) => <option key={option}>{option}</option>)}
              </select>
              {picked.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {picked.map((entry) => (
                    <li key={entry}><button type="button" className="chip" aria-label={`Remove ${entry}`} onClick={() => setProjectType(picked.filter((other) => other !== entry).join(PROJECT_JOIN))}>{entry} <X size={14} className="text-muted" /></button></li>
                  ))}
                </ul>
              )}
            </div>
          ) : <div className="field"><label htmlFor="project">What do you need?</label><select id="project" name="project" className="input" value={projectType} onChange={(event) => setProjectType(event.target.value)}><option value="">Choose a project type</option>{ENQUIRY_PROJECTS[topic]?.map((option) => <option key={option}>{option}</option>)}</select></div>}
          <div className="field content-start"><label htmlFor="stage">Where are you at? <span className="text-faint">(optional)</span></label><select id="stage" name="stage" className="input" defaultValue=""><option value="">Choose your stage</option>{ENQUIRY_STAGES.map((option) => <option key={option}>{option}</option>)}</select></div>
        </div>
        <div className="field"><label htmlFor="goal">Anything else we should know?{projectType && <span className="text-faint"> (optional)</span>}</label><textarea id="goal" name="goal" className="input !min-h-[100px]" defaultValue={initialGoal} maxLength={3000} placeholder="Describe the idea or the problem you want to solve." {...aria("goal")} />{err("goal")}</div>
        <details className="rounded-xl border border-line bg-ground px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium text-ink">Budget, timing and existing tools <span className="font-normal text-muted">(optional)</span></summary>
          <div className="mt-4 grid gap-5">
            <div className="field"><label htmlFor="budget">Approximate budget</label><select id="budget" name="budget" className="input" defaultValue=""><option value="">Select a range</option>{ENQUIRY_BUDGETS.map((option) => <option key={option}>{option}</option>)}</select></div>
            <div className="field"><label htmlFor="date">Ideal date</label><input id="date" name="date" className="input" maxLength={150} placeholder="e.g. before the March trade fair" /></div>
            <div className="field"><label htmlFor="tools">Tools or systems you already use</label><input id="tools" name="tools" className="input" maxLength={500} placeholder="Tally, Google Sheets, Zoho..." /></div>
          </div>
        </details>
      </fieldset>

      <fieldset className="grid gap-5 rounded-[22px] border border-line-strong bg-surface p-5 sm:p-7">
        <legend className="sr-only">Your contact details</legend>
        <h2 className="h3">How can we reach you?</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" className="input" autoComplete="name" maxLength={100} {...aria("name")} />{err("name")}</div>
          <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" className="input" autoComplete="email" maxLength={254} {...aria("email")} />{err("email")}</div>
          <div className="field"><label htmlFor="phone">Phone or WhatsApp <span className="text-faint">(optional)</span></label><input id="phone" name="phone" type="tel" className="input" autoComplete="tel" maxLength={18} {...aria("phone")} />{err("phone")}</div>
          <div className="field"><label htmlFor="org">Organisation <span className="text-faint">(optional)</span></label><input id="org" name="org" className="input" autoComplete="organization" maxLength={150} /></div>
        </div>
      </fieldset>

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
          {submitError} You can retry the form or <a className="link text-ember" href={whatsappLink(lastText)} target="_blank" rel="noopener noreferrer">send the details on WhatsApp</a>.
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
