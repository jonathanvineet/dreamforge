"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Minus, Plus, RotateCw, Trash2, UploadCloud } from "lucide-react";
import { ModelViewer3D, type ModelMetrics } from "@/components/ModelViewer3D";
import { useSlicedQuote } from "@/hooks/useSlicedQuote";
import { validate3DFile, type ValidationResult } from "@/lib/fileValidator";
import { EMAIL_RE, PHONE_RE, sendOrder } from "@/lib/orders";
import { useCart, type FilamentColor } from "@/context/CartContext";
import { whatsappLink } from "@/content/site";
import { inr } from "@/components/site/CartDrawer";
import { Arrow } from "@/components/site/ui";

type Mode = "upload" | "custom_design" | "cart";

const COLOURS: { id: FilamentColor; label: string; swatch: string }[] = [
  { id: "black", label: "Black", swatch: "#141414" },
  { id: "white", label: "White", swatch: "#f3f3f1" },
  { id: "grey", label: "Grey", swatch: "#66666d" },
  { id: "special", label: "Custom", swatch: "conic-gradient(#ff5b1f, #ffd23f, #3fd1ff, #b5ff3f, #ff5b1f)" },
];
const INFILLS = [15, 20, 50, 100];
const LAYERS = [
  { value: "0.20mm", label: "Standard", note: "0.20 mm", mult: 1 },
  { value: "0.12mm", label: "Fine", note: "0.12 mm", mult: 1.25 },
  { value: "0.28mm", label: "Draft", note: "0.28 mm", mult: 0.85 },
];
const FINISHES = [
  { value: "Standard Raw Print", label: "Raw", note: "Supports removed", fee: 0 },
  { value: "Hand-Sanded & Smoothed", label: "Sanded", note: "+ ₹90", fee: 90 },
  { value: "Primer Coated & Ready to Paint", label: "Primed", note: "+ ₹160", fee: 160 },
];
const USES = ["Prototype or fit-check", "Functional part", "Enclosure or mount", "Gift or decor", "Figure or collectible", "Other"];

// The browser estimate, used until the slicer answers or when it cannot (kept from the old order form).
function browserEstimate(volumeCm3: number | undefined, infill: number, layer: string, finish: string, colour: FilamentColor, qty: number) {
  const vol = volumeCm3 || 32;
  const frac = (infill / 100) * 0.84 + 0.16;
  const grams = Math.max(6, Math.round(vol * 1.24 * frac));
  const mult = LAYERS.find((l) => l.value === layer)?.mult ?? 1;
  const hours = Math.max(1, (vol * frac * mult) / 14);
  const fee = FINISHES.find((f) => f.value === finish)?.fee ?? 0;
  const unit = Math.round((grams * 6.5 + hours * 25 + 75 + fee + (colour === "special" ? 60 : 0)) * mult);
  const subtotal = unit * qty;
  const shipping = subtotal > 1200 ? 0 : 79;
  return { grams, hours: Math.round(hours * 10) / 10, unit, subtotal, shipping, total: subtotal + shipping };
}

type Errors = Partial<Record<"file" | "brief" | "name" | "phone" | "email" | "street" | "pincode" | "cart", string>>;

export function Quote() {
  const params = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get("tab") === "cart" ? "cart" : params.get("tab") === "design" ? "custom_design" : "upload");
  const { items, subtotal: cartSubtotal, clearCart } = useCart();

  const [file, setFile] = useState<File | null>(null);
  const [check, setCheck] = useState<ValidationResult | null>(null);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [drag, setDrag] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const [colour, setColour] = useState<FilamentColor>("black");
  const [colourNote, setColourNote] = useState("");
  const [infill, setInfill] = useState(20);
  const [layer, setLayer] = useState("0.20mm");
  const [finish, setFinish] = useState(FINISHES[0].value);
  const [qty, setQty] = useState(1);

  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => { const t = params.get("tab"); if (t === "cart") setMode("cart"); }, [params]);

  const pick = (f: File) => {
    const r = validate3DFile(f);
    setCheck(r); setMetrics(null);
    setFile(r.valid ? f : null);
    setErrors((e) => ({ ...e, file: r.valid ? undefined : r.error }));
  };
  const clearFile = () => { setFile(null); setCheck(null); setMetrics(null); if (fileInput.current) fileInput.current.value = ""; };

  const sliced = useSlicedQuote(file, { infill, layer_height: layer, filament_color: colour, finish, quantity: qty }, mode === "upload");
  const estimate = browserEstimate(metrics?.volumeCm3, infill, layer, finish, colour, qty);
  const price = sliced.result
    ? { grams: sliced.result.metrics.filament_grams, hours: sliced.result.metrics.print_time_hours, unit: sliced.result.pricing.unit_price, subtotal: sliced.result.pricing.subtotal, shipping: sliced.result.pricing.shipping, total: sliced.result.pricing.total }
    : estimate;
  const manual = !!file && !check?.isSTL;
  const big = !!metrics && Math.max(metrics.dimX, metrics.dimY, metrics.dimZ) > 250;
  const cartShipping = cartSubtotal > 500 || cartSubtotal === 0 ? 0 : 79;
  const colourLabel = colour === "special" ? `Custom${colourNote ? `: ${colourNote}` : ""}` : COLOURS.find((c) => c.id === colour)!.label;
  const finishLabel = FINISHES.find((f) => f.value === finish)!.label;
  const layerLabel = LAYERS.find((l) => l.value === layer)!.label;

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const next: Errors = {};
    if (mode === "upload" && !file) next.file = "Please upload a model first.";
    if (mode === "custom_design" && v("brief").length < 20) next.brief = "Tell us a little more: what it is, its rough size and what it is for.";
    if (mode === "cart" && items.length === 0) next.cart = "Your cart is empty.";
    if (v("name").length < 2) next.name = "Please enter your name.";
    if (!PHONE_RE.test(v("phone"))) next.phone = "Please enter a phone number we can reach you on.";
    if (v("email") && !EMAIL_RE.test(v("email"))) next.email = "That doesn't look like an email address.";
    if (v("street").length < 5) next.street = "Please enter the delivery address.";
    if (!/^\d{6}$/.test(v("pincode"))) next.pincode = "Please enter a 6-digit PIN code.";
    setErrors(next);
    if (Object.keys(next).length) {
      const first = Object.keys(next)[0];
      (formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`) ?? document.getElementById(`${first}-error`))?.focus();
      document.getElementById(`${first}-error`)?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }

    const address = `${v("street")}, ${v("city")} - PIN ${v("pincode")}`;
    const source = mode === "upload" ? (sliced.result ? `Quote source: slicer (${sliced.result.pricing.policy_version})` : "Quote source: browser estimate, needs review") : "";
    const notes = [v("use") && `Use: ${v("use")}`, v("deadline") && `Needed by: ${v("deadline")}`, v("notes"), manual && "Manual review: non-STL file", big && "Manual review: longest side over 250 mm", source].filter(Boolean).join("\n");

    let description = "", quoted: number | null = null, summary: Record<string, unknown> = {};
    if (mode === "upload") {
      description = `${check?.sanitizedName} (PLA, ${colourLabel}, ${layer}, ${infill}% infill, ${finishLabel}) × ${qty}`;
      quoted = manual ? null : price.total;
      summary = { file: check?.sanitizedName, size: check?.sizeFormatted, colour: colourLabel, infill: `${infill}%`, layer, finish, quantity: qty, estimate: manual ? "manual review" : inr(price.total) };
    } else if (mode === "custom_design") {
      description = `Custom design: ${v("brief").slice(0, 120)}`;
      summary = { brief: v("brief"), size: v("size") || "—", colour: colourLabel, quantity: qty };
    } else {
      description = items.map((i) => `${i.quantity}× ${i.title} (${i.filamentColor}, ${i.postFinish}) ${inr(i.lineTotal)}`).join("\n");
      quoted = cartSubtotal + cartShipping;
      summary = { items: description, total: inr(quoted) };
    }

    setState("sending");
    const ok = await sendOrder(
      {
        customer_name: v("name"), customer_phone: v("phone"), customer_email: v("email") || null, delivery_address: address,
        order_mode: mode, type: "website_order", item_description: description, quoted_price: quoted,
        notes: [mode === "custom_design" ? `Brief: ${v("brief")}\nSize: ${v("size") || "—"}` : "", notes].filter(Boolean).join("\n"),
        filament_grams: mode === "upload" && !manual ? price.grams * (sliced.result ? 1 : qty) : 0,
        print_hours: mode === "upload" && !manual ? price.hours * (sliced.result ? 1 : qty) : 0,
      },
      { ...summary, customer: v("name"), phone: v("phone"), address, notes },
      mode === "cart" ? "Shop order" : mode === "upload" ? `3D print [PLA, ${colourLabel}]` : "Custom design request",
    );
    if (ok && mode === "cart") clearCart();
    setState(ok ? "sent" : "failed");
  };

  if (state === "sent") {
    return (
      <div className="card mx-auto grid max-w-[720px] gap-5 p-8 sm:p-12" role="status">
        <CheckCircle2 className="text-ember" size={36} strokeWidth={1.5} />
        <p className="h2">Received. We'll confirm the price.</p>
        <p className="body">We review every model for printability before anything is printed. You'll hear from us on WhatsApp or by phone with the confirmed price and a delivery date; nothing is charged before you agree.</p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/shop" className="btn btn-ghost">Back to the shop</Link>
          <button type="button" className="btn btn-ghost" onClick={() => { setState("idle"); clearFile(); }}>Quote another model</button>
        </div>
      </div>
    );
  }

  const err = (k: keyof Errors) => errors[k] && <p id={`${k}-error`} tabIndex={-1} className="error">{errors[k]}</p>;
  const aria = (k: keyof Errors) => ({ "aria-invalid": !!errors[k] || undefined, "aria-describedby": errors[k] ? `${k}-error` : undefined });

  const waText = mode === "cart"
    ? `Hi DreamForge, I'd like to order:\n${items.map((i) => `${i.quantity}× ${i.title}`).join("\n")}`
    : mode === "upload" ? `Hi DreamForge, I'd like a 3D print quote for ${check?.sanitizedName ?? "my model"} (${colourLabel}, ${infill}% infill, ${layerLabel}, ${finishLabel}, qty ${qty}).`
    : "Hi DreamForge, I'd like a custom 3D design.";

  return (
    <>
      <div className="glass mb-12 flex w-full max-w-[560px] gap-1 rounded-full p-1.5" role="tablist" aria-label="What do you want to order?">
        {([["upload", "Upload a model"], ["custom_design", "Describe an idea"], ["cart", `Shop cart${items.length ? ` (${items.length})` : ""}`]] as const).map(([m, label]) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErrors({}); }}
            className={`h-11 flex-1 whitespace-nowrap rounded-full px-3 text-[14px] transition-colors sm:text-[15px] ${mode === m ? "bg-ink text-ground" : "text-muted hover:text-ink"}`}>
            {label}
          </button>
        ))}
      </div>

      <form ref={formRef} onSubmit={submit} noValidate className="grid gap-12 lg:grid-cols-12">
        <div className="grid content-start gap-14 lg:col-span-7">
          {mode === "upload" && (
            <>
              <Step n="01" title="Upload your model">
                {!file ? (
                  <div
                    onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
                    onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); }}
                    className={`relative grid place-items-center gap-4 rounded-[22px] border border-dashed px-6 py-14 text-center transition-colors ${drag ? "border-ember bg-ember-soft" : "border-line-strong bg-surface/50 hover:border-[rgb(242_237_230/0.35)]"}`}>
                    <span className="grid h-14 w-14 place-items-center rounded-full bg-raised text-ember"><UploadCloud size={24} strokeWidth={1.5} /></span>
                    <p className="text-[18px] text-ink">Drop a file here, or <button type="button" onClick={() => fileInput.current?.click()} className="link text-ember" aria-describedby="file-formats">choose one</button></p>
                    <p id="file-formats" className="text-[14px] text-muted">STL gets an instant price. 3MF, OBJ and STEP are priced after review. Up to 50 MB.</p>
                    <input ref={fileInput} name="file" type="file" accept=".stl,.3mf,.obj,.step,.stp" className="sr-only" tabIndex={-1} onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])} />
                  </div>
                ) : (
                  <div className="grid gap-4">
                    <ModelViewer3D file={file} infillPercent={infill} filamentColor={colour} onMetricsComputed={setMetrics} />
                    <div className="flex items-center justify-between gap-4 rounded-[16px] border border-line px-4 py-3">
                      <span className="min-w-0"><span className="mono block truncate text-[13px] text-ink">{check?.sanitizedName}</span><span className="text-[13px] text-faint">{check?.formatLabel} · {check?.sizeFormatted}</span></span>
                      <button type="button" onClick={clearFile} className="btn btn-ghost btn-sm"><Trash2 size={14} /> Remove</button>
                    </div>
                    {(manual || big) && (
                      <p className="flex gap-3 rounded-[16px] border border-ember/30 bg-ember-soft p-4 text-[14px] text-ink"><AlertTriangle size={18} className="mt-0.5 shrink-0 text-ember" />
                        {manual ? "This format is priced by hand: we open it in CAD, check it and send you a confirmed price." : "This is a large model. We'll check whether it prints in one piece or needs splitting, and confirm the price."}
                      </p>
                    )}
                  </div>
                )}
                {err("file")}
              </Step>

              <Step n="02" title="Choose the print">
                <Colours colour={colour} setColour={setColour} note={colourNote} setNote={setColourNote} />
                <Choice legend="Infill" hint="How solid the inside is. 20% suits most parts; 100% for strength.">
                  {INFILLS.map((x) => <Opt key={x} on={infill === x} onClick={() => setInfill(x)}>{x}%</Opt>)}
                </Choice>
                <Choice legend="Layer height">
                  {LAYERS.map((l) => <Opt key={l.value} on={layer === l.value} onClick={() => setLayer(l.value)}><span>{l.label}</span><span className="text-[12px] text-faint">{l.note}</span></Opt>)}
                </Choice>
                <Choice legend="Finish">
                  {FINISHES.map((f) => <Opt key={f.value} on={finish === f.value} onClick={() => setFinish(f.value)}><span>{f.label}</span><span className="text-[12px] text-faint">{f.note}</span></Opt>)}
                </Choice>
                <Qty qty={qty} setQty={setQty} />
              </Step>
            </>
          )}

          {mode === "custom_design" && (
            <Step n="01" title="Describe what you need">
              <div className="field"><label htmlFor="brief">What should we design and print?</label>
                <textarea id="brief" name="brief" className="input" placeholder="A wall mount for a router, a nameplate for a desk, a replacement knob..." {...aria("brief")} />{err("brief")}</div>
              <div className="field"><label htmlFor="size">Rough size <span className="text-faint">(optional)</span></label><input id="size" name="size" className="input" placeholder="About 12 × 8 × 4 cm" /></div>
              <Colours colour={colour} setColour={setColour} note={colourNote} setNote={setColourNote} />
              <Qty qty={qty} setQty={setQty} />
              <p className="text-[14px] text-muted">Design time is quoted separately from printing. Send photos or sketches on WhatsApp once we reply.</p>
            </Step>
          )}

          {mode === "cart" && (
            <Step n="01" title="Your cart">
              {items.length === 0 ? (
                <div className="grid justify-items-start gap-4 rounded-[22px] border border-line p-6">
                  <p className="text-muted">Your cart is empty.</p>
                  <Link href="/shop" className="btn btn-ghost">Browse the shop</Link>
                </div>
              ) : (
                <ul className="rows">
                  {items.map((i) => (
                    <li key={i.productId} className="flex items-center gap-4 py-4">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[12px] bg-surface">{i.image && <img src={i.image} alt="" className="h-full w-full object-cover" />}</div>
                      <span className="grid flex-1 gap-0.5"><span className="text-ink">{i.title}</span><span className="text-[13px] text-muted">{i.quantity} × · {i.filamentColor} · {i.postFinish.replace("Standard Raw Print", "Raw")}</span></span>
                      <span className="mono text-[14px]">{inr(i.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {err("cart")}
            </Step>
          )}

          <Step n={mode === "upload" ? "03" : "02"} title="Where should it go?">
            <div className="grid gap-6 sm:grid-cols-2">
              <F id="name" label="Your name" auto="name" aria={aria} err={err} />
              <F id="phone" label="Phone or WhatsApp" type="tel" auto="tel" aria={aria} err={err} />
              <F id="email" label="Email" optional type="email" auto="email" aria={aria} err={err} />
              <F id="pincode" label="PIN code" auto="postal-code" inputMode="numeric" aria={aria} err={err} />
            </div>
            <F id="street" label="Street address" auto="street-address" aria={aria} err={err} />
            <F id="city" label="City and state" optional auto="address-level2" aria={aria} err={err} />
            {mode !== "cart" && (
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="field"><label htmlFor="use">What is it for?</label>
                  <select id="use" name="use" className="input" defaultValue="">{["", ...USES].map((u) => <option key={u} value={u}>{u || "Choose one"}</option>)}</select></div>
                <F id="deadline" label="Needed by" optional aria={aria} err={err} placeholder="e.g. 20 December" />
              </div>
            )}
            <div className="field"><label htmlFor="notes">Notes <span className="text-faint">(optional)</span></label><textarea id="notes" name="notes" className="input !min-h-[100px]" placeholder="Tolerances, orientation, anything we should know." /></div>
          </Step>
        </div>

        {/* the estimate */}
        <aside className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
          <div className="card grid gap-6 p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">{mode === "cart" ? "Order summary" : "Estimate"}</p>
              {mode === "upload" && file && !manual && (
                <span className={`mono rounded-full px-2.5 py-1 text-[10px] uppercase tracking-[0.06em] ${sliced.result ? "bg-[rgb(70_200_120/0.13)] text-[#7fdca3]" : "bg-white/[0.06] text-muted"}`}>
                  {sliced.loading ? "Slicing…" : sliced.result ? "Sliced" : "Browser estimate"}
                </span>
              )}
            </div>

            {mode === "upload" && (
              !file ? <p className="text-muted">Upload an STL to see the price, print time and material.</p>
              : manual ? <p className="text-ink">Priced by hand after review. You'll get the confirmed price on WhatsApp.</p>
              : (
                <>
                  <dl className="grid gap-3 text-[15px]">
                    <Row k="Material" v={`PLA, ${colourLabel}`} />
                    <Row k="Settings" v={`${infill}% · ${layerLabel} · ${finishLabel}`} />
                    <Row k="Filament" v={sliced.loading ? "…" : `${price.grams} g`} />
                    <Row k="Print time" v={sliced.loading ? "…" : sliced.result?.metrics.print_time_formatted ?? `~${price.hours} h`} />
                    <Row k={`Price × ${qty}`} v={sliced.loading ? "…" : inr(price.subtotal)} />
                    <Row k="Shipping" v={sliced.loading ? "…" : price.shipping ? inr(price.shipping) : "Free"} />
                  </dl>
                  <div className="flex items-baseline justify-between border-t border-line pt-5">
                    <span className="text-muted">Estimated total</span>
                    <span className={`mono text-[34px] leading-none text-ink transition-opacity ${sliced.loading ? "opacity-40" : ""}`}>{inr(price.total)}</span>
                  </div>
                  {sliced.error && (
                    <p className="flex items-start justify-between gap-3 text-[13px] text-muted">{sliced.error}
                      <button type="button" onClick={sliced.retry} className="flex shrink-0 items-center gap-1.5 text-ember"><RotateCw size={13} /> Retry</button></p>
                  )}
                </>
              )
            )}
            {mode === "custom_design" && <p className="text-muted">Design and printing are quoted together once we understand the part. Most replies include a first price range.</p>}
            {mode === "cart" && (
              <dl className="grid gap-3 text-[15px]">
                <Row k="Items" v={String(items.reduce((a, i) => a + i.quantity, 0))} />
                <Row k="Subtotal" v={inr(cartSubtotal)} />
                <Row k="Shipping" v={cartShipping ? inr(cartShipping) : "Free"} />
                <div className="flex items-baseline justify-between border-t border-line pt-5">
                  <dt className="text-muted">Total</dt><dd className="mono text-[34px] leading-none">{inr(cartSubtotal + cartShipping)}</dd>
                </div>
              </dl>
            )}

            <p className="rounded-[14px] bg-white/[0.03] p-4 text-[13px] leading-relaxed text-muted">
              <span className="text-ink">Preliminary.</span> We confirm the final price after checking the model. Nothing is charged before you agree; payment is arranged when we confirm.
            </p>

            {state === "failed" && (
              <p className="text-[14px] text-ink" role="alert">That didn't send. <a className="link text-ember" href={whatsappLink(waText)} target="_blank" rel="noopener noreferrer">Send the same request on WhatsApp</a>.</p>
            )}
            <button type="submit" className="btn btn-primary w-full" disabled={state === "sending"}>
              {state === "sending" ? "Sending…" : <>{mode === "cart" ? "Place the order" : "Request this print"} <Arrow /></>}
            </button>
            <a href={whatsappLink(waText)} target="_blank" rel="noopener noreferrer" className="link mx-auto text-[14px] text-muted hover:text-ink">Or ask on WhatsApp</a>
          </div>
        </aside>
      </form>
    </>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-7" aria-label={title}>
      <h2 className="flex items-baseline gap-4"><span className="mono text-[13px] text-ember">{n}</span><span className="h3 !text-[26px]">{title}</span></h2>
      {children}
    </section>
  );
}
function Choice({ legend, hint, children }: { legend: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-3 text-[14px] font-medium">{legend}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 [&:has(>:nth-child(3):last-child)]:sm:grid-cols-3">{children}</div>
      {hint && <p className="text-[13px] text-faint">{hint}</p>}
    </fieldset>
  );
}
function Opt({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className="option flex-col !gap-0.5 py-2.5">{children}</button>;
}
function Colours({ colour, setColour, note, setNote }: { colour: FilamentColor; setColour: (c: FilamentColor) => void; note: string; setNote: (s: string) => void }) {
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-3 text-[14px] font-medium">Colour <span className="font-normal text-faint">PLA</span></legend>
      <div className="grid grid-cols-4 gap-2">
        {COLOURS.map((c) => (
          <button key={c.id} type="button" aria-pressed={colour === c.id} onClick={() => setColour(c.id)} className="option flex-col !gap-2 py-3">
            <span className="h-6 w-6 rounded-full border border-white/20" style={{ background: c.swatch }} /><span className="text-[13px]">{c.label}</span>
          </button>
        ))}
      </div>
      {colour === "special" && <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Which colour? We confirm availability (+ ₹60)" aria-label="Custom colour" />}
    </fieldset>
  );
}
function Qty({ qty, setQty }: { qty: number; setQty: (f: (q: number) => number) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[14px] font-medium">Quantity</span>
      <div className="flex items-center rounded-full border border-line-strong">
        <button type="button" className="grid h-11 w-11 place-items-center text-muted hover:text-ink" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="One fewer"><Minus size={15} /></button>
        <span className="mono w-10 text-center" aria-live="polite">{qty}</span>
        <button type="button" className="grid h-11 w-11 place-items-center text-muted hover:text-ink" onClick={() => setQty((q) => Math.min(500, q + 1))} aria-label="One more"><Plus size={15} /></button>
      </div>
    </div>
  );
}
function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex items-baseline justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="mono text-right text-[14px] text-ink">{v}</dd></div>;
}
type AriaFn = (k: keyof Errors) => Record<string, unknown>;
function F({ id, label, optional, type = "text", auto, inputMode, placeholder, aria, err }: { id: string; label: string; optional?: boolean; type?: string; auto?: string; inputMode?: "numeric"; placeholder?: string; aria: AriaFn; err: (k: keyof Errors) => React.ReactNode }) {
  const k = id as keyof Errors;
  return (
    <div className="field">
      <label htmlFor={id}>{label} {optional && <span className="text-faint">(optional)</span>}</label>
      <input id={id} name={id} type={type} className="input" autoComplete={auto} inputMode={inputMode} placeholder={placeholder} {...aria(k)} />
      {err(k)}
    </div>
  );
}
