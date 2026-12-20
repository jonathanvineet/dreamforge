"use client";

import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ImagePlus, Minus, Plus, ShoppingBag, Sparkles, Trash2 } from "lucide-react";
import type { ModelMetrics } from "@/components/ModelViewer3D";
import { estimatePrint, fitsBed } from "@/lib/printEstimate";
import { ALLOWED_EXTENSIONS, formatBytes, sanitizeFilename, validate3DFile } from "@/lib/fileValidator";
import { isPhoto, MAX_CART_LINES, MAX_PHOTO_BYTES, MAX_QUANTITY, photoFilename, teamPicksText, type CartItem, type TeamSetting, type CustomPrint, type FilamentColor, type LayerHeight } from "@/lib/cart";
import { saveCartFile } from "@/lib/cartFiles";
import { MAX_UPLOAD_BYTES, packModel, packPhoto } from "@/lib/packFile";
import { useCart } from "@/context/CartContext";
import { inr } from "@/components/site/CartDrawer";
import { Arrow } from "@/components/site/ui";

const ModelViewer3D = dynamic(() => import("@/components/ModelViewer3D").then((module) => module.ModelViewer3D), {
  loading: () => <div className="grid h-72 place-items-center rounded-2xl border border-line bg-surface text-sm text-muted" role="status">Loading preview…</div>,
});

const COLOURS: { id: FilamentColor; label: string; swatch: string }[] = [
  { id: "black", label: "Black", swatch: "#26272b" },
  { id: "white", label: "White", swatch: "#f3f3f1" },
  { id: "grey", label: "Grey", swatch: "#787c86" },
  { id: "special", label: "Custom", swatch: "conic-gradient(#ff5b1f, #ffd23f, #4dbea7, #5e69dc, #ff5b1f)" },
];
const INFILLS = [{ value: 15, label: "Light" }, { value: 20, label: "Everyday" }, { value: 50, label: "Dense" }, { value: 100, label: "Solid" }];
const LAYERS = [
  { value: "0.28mm", label: "Draft", note: "0.28 mm" },
  { value: "0.20mm", label: "Standard", note: "0.20 mm" },
  { value: "0.12mm", label: "Fine", note: "0.12 mm" },
] as const;
const FINISHES = [
  { value: "Standard Raw Print", label: "Raw", note: "Supports removed", fee: 0 },
  { value: "Hand-Sanded & Smoothed", label: "Sanded", note: "+ ₹90", fee: 90 },
  { value: "Primer Coated & Ready to Paint", label: "Primed", note: "+ ₹160", fee: 160 },
];

export function Quote() {
  const initialMode = useSearchParams().get("tab") === "design" ? "design" : "upload";
  return <Configurator key={initialMode} initialMode={initialMode} />;
}

function Configurator({ initialMode }: { initialMode: "design" | "upload" }) {
  const router = useRouter();
  const { addItem, items, ready } = useCart();
  const [mode, setMode] = useState(initialMode);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [drag, setDrag] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadControl = useRef<HTMLButtonElement>(null);
  const [colour, setColour] = useState<FilamentColor>("black");
  const [colourNote, setColourNote] = useState("");
  const [infill, setInfill] = useState(20);
  const [layer, setLayer] = useState<LayerHeight>("0.20mm");
  const [finish, setFinish] = useState(FINISHES[0].value);
  const [qty, setQty] = useState(1);
  const [team, setTeam] = useState<TeamSetting[]>([]); // settings left to the workshop; picking a value takes it back
  const [brief, setBrief] = useState("");
  const [size, setSize] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoError, setPhotoError] = useState("");
  const photoInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!photo) { setPhotoUrl(""); return; }
    const url = URL.createObjectURL(photo);
    setPhotoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  const [adding, setAdding] = useState(false);
  const [packing, setPacking] = useState("");
  const [cartError, setCartError] = useState("");
  const addingRef = useRef(false);
  const upload = mode === "upload";
  const teamKeys: TeamSetting[] = upload ? ["colour", "infill", "layer", "finish"] : ["colour"]; // what this mode asks
  const teamNow = team.filter((key) => teamKeys.includes(key));
  const allTeam = teamKeys.every((key) => team.includes(key));
  const isTeam = (key: TeamSetting) => team.includes(key);
  const teamPick = (key: TeamSetting) => setTeam((now) => now.includes(key) ? now : [...now, key]);
  const choose = (key: TeamSetting) => setTeam((now) => now.filter((k) => k !== key)); // a customer's own pick overrides
  const check = file ? validate3DFile(file) : null;
  const big = !!metrics && !fitsBed(metrics.dimX, metrics.dimY, metrics.dimZ);
  const use = {  // what the estimate and the cart line carry: the house default where the team picks
    colour: isTeam("colour") ? "black" as FilamentColor : colour, infill: isTeam("infill") ? 20 : infill,
    layer: isTeam("layer") ? "0.20mm" as LayerHeight : layer, finish: isTeam("finish") ? FINISHES[0].value : finish,
  };
  const finishFee = FINISHES.find((option) => option.value === use.finish)?.fee ?? 0;
  const price = metrics?.print ? estimatePrint(metrics.print, use.infill, use.layer, finishFee, use.colour) : null;
  const measuring = upload && !!file && !!check?.isSTL && !metrics;
  const manual = !!file && (!check?.isSTL || !!big);
  const showEstimate = upload && !manual && price;

  function pick(selected: File) {
    const validation = validate3DFile(selected);
    setFileError(validation.error ?? "");
    if (!validation.valid) return;
    setMetrics(null);
    setCartError("");
    setFile(selected);
  }

  function pickPhoto(selected: File) {
    const name = selected.name.toLowerCase();
    if (!isPhoto(selected) && !name.endsWith(".pdf")) { setPhotoError("That doesn’t look like a photo. Pick a picture from your gallery or camera."); return; }
    if (name.endsWith(".pdf")) { setPhotoError("That’s a PDF. Take a screenshot of it and add that instead."); return; }
    setPhotoError("");
    setPhoto(selected);
  }

  async function addToCart() {
    if (addingRef.current || !ready) return;
    if (items.length >= MAX_CART_LINES) { setCartError(`Your cart can hold up to ${MAX_CART_LINES} items per order.`); return; }
    if (upload && (!file || !check)) { setFileError("Choose a model before adding it to your cart."); uploadControl.current?.focus(); return; }
    if (!upload && brief.trim().length < 20) { setCartError("Describe what you want us to make in at least 20 characters."); document.getElementById("brief")?.focus(); return; }

    addingRef.current = true;
    setAdding(true);
    setCartError("");
    try {
      const id = crypto.randomUUID();
      let custom: CustomPrint;
      if (upload && file && check) {
        setPacking("Packing your model…");  // compressed here, so checkout uploads a fraction of the file
        const packed = await packModel(file);
        if (packed.bytes > MAX_UPLOAD_BYTES) {
          setCartError(`This model is still ${formatBytes(packed.bytes)} after packing; the limit is ${formatBytes(MAX_UPLOAD_BYTES)}. Reduce its triangle count (decimate) in your CAD tool, or send it to us on WhatsApp.`);
          return;
        }
        await saveCartFile(id, packed.blob);
        const estimateUnit = showEstimate ? showEstimate.unit : null;
        custom = { kind: "model", filename: check.sanitizedName, bytes: packed.bytes, originalBytes: file.size, infill: use.infill, estimateUnit, ...(teamNow.length ? { team: teamNow } : {}), estimateGrams: showEstimate ? showEstimate.grams : undefined, estimateHours: showEstimate ? showEstimate.hours : undefined, source: estimateUnit === null ? "review" : "browser" };
      } else {
        let photoInfo: { filename: string; bytes: number } | null = null;
        if (photo) {  // scaled down to a sensible JPEG here, uploaded at checkout like a model
          setPacking("Preparing your photo…");
          const packed = await packPhoto(photo);
          if (packed.bytes > MAX_PHOTO_BYTES) { setPhotoError("This photo is too large to send. A screenshot of it works just as well."); return; } // (a 50 MB+ photo the browser can't shrink: practically never)
          photoInfo = { filename: sanitizeFilename(photoFilename(photo.name, photo.type, packed.how === "jpeg")), bytes: packed.bytes };
          await saveCartFile(id, packed.blob);
        }
        custom = { kind: "design", brief: brief.trim(), size: size.trim(), ...(teamNow.length ? { team: teamNow } : {}), ...(photoInfo ? { photo: photoInfo } : {}) };
      }
      const item: Omit<CartItem, "lineTotal"> = {
        productId: id, title: custom.kind === "model" ? custom.filename : "Custom design",
        image: null, category: "Custom printing", basePrice: 0, dimensions: null, quantity: qty,
        filamentColor: use.colour, specialColorNote: isTeam("colour") ? "" : colourNote.trim(), layerHeight: use.layer, postFinish: use.finish, custom,
      };
      addItem(item);
      router.push("/cart");
    } catch {
      setCartError(`We couldn’t save the ${upload ? "model" : "photo"} in this browser. Free up some storage and try again.`);
    } finally {
      addingRef.current = false;
      setAdding(false);
      setPacking("");
    }
  }

  return (
    <>
      <div className="mb-9 flex w-full max-w-[440px] gap-1 rounded-full border border-line-strong bg-surface p-1.5 lg:mb-12" role="group" aria-label="Quote type">
        {([["upload", "Upload a model"], ["design", "Describe an idea"]] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={mode === value} disabled={adding} onClick={() => { setMode(value); setCartError(""); }}
            className={`min-h-11 flex-1 rounded-full px-2 text-[14px] transition-colors sm:text-[15px] ${mode === value ? "bg-ink text-ground" : "text-muted hover:text-ink"}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="quote-columns grid gap-12">
        <div className="grid min-w-0 content-start gap-12 lg:gap-14">
          {upload ? (
            <Step n="01" title="Upload your model">
              <input ref={fileInput} type="file" accept={ALLOWED_EXTENSIONS.join(",")} hidden onChange={(event) => {
                const selected = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (selected) pick(selected);
              }} />
              {!file ? (
                <button ref={uploadControl} type="button" onClick={() => fileInput.current?.click()}
                  aria-label="Choose a model file" aria-describedby={fileError ? "file-formats file-error" : "file-formats"}
                  onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; setDrag(true); }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(event) => { event.preventDefault(); setDrag(false); if (event.dataTransfer.files[0]) pick(event.dataTransfer.files[0]); }}
                  className="quote-dropzone relative isolate grid min-h-[200px] w-full cursor-pointer place-content-center justify-items-center gap-3 overflow-hidden rounded-[22px] border border-dashed px-6 py-10 text-center transition-colors sm:min-h-[252px] sm:px-8 sm:py-14"
                  data-dragging={drag}>
                  <span className="pointer-events-none text-[18px] font-medium text-ink">
                    {drag ? "Release to load the model" : <>Drop a file here, or <span className="text-ember">choose one</span></>}
                  </span>
                  <span id="file-formats" className="pointer-events-none max-w-[58ch] text-sm leading-relaxed text-muted">STL gets an instant price. 3MF, OBJ and STEP are priced after review. Up to 50 MB; we compress it in your browser before it’s sent.</span>
                  <svg aria-hidden="true" viewBox="0 0 200 100" className="pointer-events-none absolute bottom-3 right-5 -z-10 hidden w-[23%] max-w-[156px] -rotate-12 text-ember opacity-30 sm:block" fill="currentColor">
                    <path d="M3 10 49 24l26 18 13-8 2-19 10 10 10-10 2 19 13 8 26-18L197 10l-25 38-22-3-8 23-20-8-22 29-22-29-20 8-8-23-22 3Z" fillOpacity=".17" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
                    <path d="m3 10 44 21 28 20 25 27 25-27 28-20 44-21M75 42l25 13 25-13" fill="none" stroke="currentColor" strokeWidth=".8"/>
                  </svg>
                </button>
              ) : (
                <div className="grid gap-3">
                  <ModelViewer3D file={file} filamentColor={colour} onMetricsComputed={setMetrics} />
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
                    <span className="text-[13px] text-muted">{check?.formatLabel} · {check?.sizeFormatted}</span>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" disabled={adding} onClick={() => fileInput.current?.click()} className="btn btn-ghost btn-sm">Replace</button>
                      <button type="button" disabled={adding} onClick={() => { setFile(null); setMetrics(null); setFileError(""); requestAnimationFrame(() => uploadControl.current?.focus()); }} className="btn btn-ghost btn-sm"><Trash2 size={14} /> Remove</button>
                    </div>
                  </div>
                  {manual && <p className="flex gap-3 rounded-xl border border-ember/30 bg-ember-soft p-4 text-sm"><AlertTriangle size={18} className="mt-0.5 shrink-0 text-ember" />{big ? "This model is bigger than our 220 × 220 × 300 mm print bed. We’ll check whether it needs to be split before confirming the price." : "We’ll review this file and confirm the price after you place the order."}</p>}
                </div>
              )}
              {fileError && <p id="file-error" className="error" role="alert">{fileError}</p>}
            </Step>
          ) : (
            <Step n="01" title="Describe what you need">
              <div className="field"><label htmlFor="brief">What should we design and print?</label><textarea id="brief" className="input" maxLength={2000} value={brief} onChange={(event) => setBrief(event.target.value)} placeholder="A wall mount for a router, a nameplate, a replacement knob…" /></div>
              <div className="field"><label htmlFor="size">Rough size <span className="text-muted">(optional)</span></label><input id="size" className="input" maxLength={150} value={size} onChange={(event) => setSize(event.target.value)} placeholder="About 12 × 8 × 4 cm" /></div>
              <div className="field">
                <span className="label" id="photo-label">Reference photo <span className="text-muted">(optional)</span></span>
                {/* A real (visually hidden, not display:none) input opened by its <label>: iOS Safari only offers Photo Library /
                    Take Photo for a plain image/* accept, and doesn't reliably open a display:none input clicked from code. */}
                <input ref={photoInput} id="photo-input" type="file" accept="image/*" className="sr-only" tabIndex={-1} disabled={adding}
                  aria-labelledby="photo-label" aria-describedby={photoError ? "photo-note photo-error" : "photo-note"} onChange={(event) => {
                  const selected = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (selected) pickPhoto(selected);
                }} />
                {photo ? (
                  <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-3">
                    {photoUrl && <img src={photoUrl} alt="Your reference photo" className="h-20 w-20 shrink-0 rounded-xl object-cover" />}
                    <div className="grid min-w-0 flex-1 gap-2">
                      <p className="truncate text-sm">{photo.name} <span className="text-muted">· {formatBytes(photo.size)}</span></p>
                      <div className="flex flex-wrap gap-2">
                        <label htmlFor="photo-input" className={`btn btn-ghost btn-sm ${adding ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>Replace</label>
                        <button type="button" disabled={adding} onClick={() => { setPhoto(null); setPhotoError(""); }} className="btn btn-ghost btn-sm"><Trash2 size={14} /> Remove</button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label htmlFor="photo-input" tabIndex={0} role="button" aria-labelledby="photo-label" aria-describedby={photoError ? "photo-note photo-error" : "photo-note"}
                    onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); photoInput.current?.click(); } }}
                    onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; }}
                    onDrop={(event) => { event.preventDefault(); if (event.dataTransfer.files[0]) pickPhoto(event.dataTransfer.files[0]); }}
                    className={`quote-dropzone flex min-h-[96px] w-full items-center justify-center gap-3 rounded-2xl border border-dashed px-5 py-5 text-sm ${adding ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
                    <ImagePlus size={20} className="shrink-0 text-ember" aria-hidden="true" />
                    <span>Add a photo or sketch, <span className="text-ember">choose one</span></span>
                  </label>
                )}
                <p id="photo-note" className="text-xs text-muted">A picture of the part, a sketch or something similar helps us quote faster. Any photo from your gallery or camera works.</p>
                {photoError && <p id="photo-error" className="error" role="alert">{photoError}</p>}
              </div>
            </Step>
          )}

          <Step n="02" title="Choose the print">
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line-strong bg-surface p-4">
              <input type="checkbox" className="peer sr-only" checked={allTeam} onChange={(event) => setTeam(event.target.checked ? teamKeys : [])} />
              <span aria-hidden="true" className="mt-0.5 grid h-6 w-10 shrink-0 rounded-full bg-fg/[0.12] p-0.5 transition-colors peer-checked:bg-ember peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-ember">
                <span className={`h-5 w-5 rounded-full bg-ground shadow transition-transform ${allTeam ? "translate-x-4" : ""}`} />
              </span>
              <span className="grid gap-0.5">
                <span className="flex items-center gap-1.5 font-medium"><Sparkles size={15} className="text-ember" aria-hidden="true" />Let our team decide</span>
                <span className="text-sm text-muted">
                  {teamNow.length && !allTeam ? `${teamPicksText(teamNow)}. You chose the rest.` : upload
                    ? "We pick the colour, infill, layer height and finish that suit your part. Choose any of them below to set it yourself."
                    : "We pick the colour that suits your part. Choose one below to set it yourself."}
                </span>
              </span>
            </label>
            <div className="quote-settings divide-y divide-line rounded-[20px] border border-line-strong bg-surface px-4 sm:px-5">
              <SettingsGroup title="Colour" detail="PLA" count={5}
                extra={colour === "special" && !isTeam("colour") && <input className="input !min-h-10 !py-1.5" maxLength={140} value={colourNote} onChange={(event) => setColourNote(event.target.value)} placeholder="Which colour?" aria-label="Custom filament colour" />}>
                <TeamOption name="quote-filament" selected={isTeam("colour")} onChange={() => teamPick("colour")} />
                {COLOURS.map((option) => <Option key={option.id} name="quote-filament" value={option.id} selected={!isTeam("colour") && colour === option.id} onChange={() => { setColour(option.id); choose("colour"); }}>
                  <span aria-hidden="true" className="quote-setting-swatch" style={{ background: option.swatch }} />{option.label}
                </Option>)}
              </SettingsGroup>
              {upload && (
                <>
                  <SettingsGroup title="Infill" count={5}>
                    <TeamOption name="quote-infill" selected={isTeam("infill")} onChange={() => teamPick("infill")} />
                    {INFILLS.map((option) => <Option key={option.value} name="quote-infill" value={option.value} selected={!isTeam("infill") && infill === option.value} onChange={() => { setInfill(option.value); choose("infill"); }}>
                      <span className="mono">{option.value}%</span><span className="sr-only"> {option.label}</span>
                    </Option>)}
                  </SettingsGroup>
                  <SettingsGroup title="Layer height" count={4}>
                    <TeamOption name="quote-layer" selected={isTeam("layer")} onChange={() => teamPick("layer")} />
                    {LAYERS.map((option) => <Option key={option.value} name="quote-layer" value={option.value} selected={!isTeam("layer") && layer === option.value} onChange={() => { setLayer(option.value); choose("layer"); }}>
                      <span>{option.label}</span><span className="quote-setting-detail mono">{option.note}</span>
                    </Option>)}
                  </SettingsGroup>
                  <SettingsGroup title="Finish" count={4}>
                    <TeamOption name="quote-finish" selected={isTeam("finish")} onChange={() => teamPick("finish")} />
                    {FINISHES.map((option) => <Option key={option.value} name="quote-finish" value={option.value} selected={!isTeam("finish") && finish === option.value} onChange={() => { setFinish(option.value); choose("finish"); }}>
                      <span>{option.label}</span><span className="quote-setting-detail">{option.note}</span>
                    </Option>)}
                  </SettingsGroup>
                </>
              )}
              <div className="quote-settings-row quote-quantity-row">
                <span className="quote-settings-label" id="quote-quantity">Quantity</span>
                <div className="flex w-fit items-center rounded-xl border border-line-strong bg-ground" role="group" aria-labelledby="quote-quantity">
                  <button type="button" disabled={qty === 1} className="grid h-10 w-10 place-items-center text-muted hover:text-ink disabled:opacity-40" onClick={() => setQty(qty - 1)} aria-label="One fewer copy"><Minus size={14} /></button>
                  <span className="mono w-8 text-center text-sm" aria-live="polite">{qty}</span>
                  <button type="button" disabled={qty === MAX_QUANTITY} className="grid h-10 w-10 place-items-center text-muted hover:text-ink disabled:opacity-40" onClick={() => setQty(qty + 1)} aria-label="One more copy"><Plus size={14} /></button>
                </div>
              </div>
            </div>
            {file?.name.toLowerCase().endsWith(".3mf") && <p className="text-xs text-muted">The preview shows embedded colours. We’ll confirm filament choices with you.</p>}
          </Step>
        </div>

        <aside aria-label="Print summary" className="quote-estimate min-w-0 lg:sticky lg:top-28 lg:self-start">
          <div className="grid gap-6 rounded-[22px] border border-line-strong bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="h3">{upload ? "Estimate" : "Design request"}</h2>
              {showEstimate && <span className="rounded-full border border-line-strong px-2.5 py-1 text-xs text-muted">Instant estimate</span>}
            </div>
            {showEstimate ? (
              <>
                <div><p className="mono text-3xl text-ink">{inr(showEstimate.unit * qty)}</p><p className="text-sm text-muted">{qty} {qty === 1 ? "copy" : "copies"} · Shipping calculated at checkout</p></div>
                {teamNow.length > 0 && <p className="text-sm text-muted">{teamPicksText(teamNow)}. Priced with our usual {[isTeam("infill") && "20% infill", isTeam("layer") && "0.20 mm layers", isTeam("finish") && "raw finish", isTeam("colour") && "colour"].filter(Boolean).join(", ")}; we confirm the final price with you.</p>}
                <dl className="grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
                  <div><dt className="text-muted">Filament</dt><dd>{showEstimate.grams} g</dd></div>
                  <div><dt className="text-muted">Print time</dt><dd>{showEstimate.printTime}</dd></div>
                </dl>
              </>
            ) : (
              <p className="text-muted">{!upload ? "We’ll review your brief and confirm design and printing costs." : !file ? "Upload an STL to see the price, print time and material." : measuring && !manual ? "Measuring your model…" : "We’ll confirm the price after reviewing your model."}</p>
            )}
            {upload && <p className="rounded-xl bg-fg/[0.035] p-4 text-sm leading-relaxed text-muted"><strong className="font-medium text-ink">Preliminary.</strong> We confirm the final price after checking the model. Nothing is charged before you agree. Payment is arranged when we confirm.</p>}
            {cartError && <p role="alert" className="error">{cartError}</p>}
            <button type="button" onClick={addToCart} disabled={adding || !ready} className="btn btn-primary w-full"><ShoppingBag size={17} /> {adding ? packing || "Saving…" : "Add to cart"} <Arrow /></button>
            <p className="text-center text-xs text-muted">You’ll enter your delivery details in the cart.</p>
          </div>
        </aside>
      </div>
    </>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return <section className="quote-step grid min-w-0" aria-label={title}><h2 className="quote-step-title flex items-center gap-3"><span className="mono text-[12px] text-ember">{n}</span><span className="font-semibold tracking-tight [font-size:clamp(21px,2vw,26px)]">{title}</span></h2>{children}</section>;
}
function SettingsGroup({ title, detail, count = 3, children, extra }: { title: string; detail?: string; count?: 3 | 4 | 5; children: React.ReactNode; extra?: React.ReactNode }) {
  return <fieldset className="min-w-0">
    <legend className="sr-only">{title}{detail ? ` (${detail})` : ""}</legend>
    <div className="quote-settings-row">
      <span aria-hidden="true" className="quote-settings-label">{title}{detail && <small>{detail}</small>}</span>
      <div className="grid min-w-0 gap-2">
        <div className="quote-setting-rail" data-options={count}>{children}</div>
        {extra}
      </div>
    </div>
  </fieldset>;
}
function Option({ name, value, selected, onChange, children, team }: { name: string; value: string | number; selected: boolean; onChange: () => void; children: React.ReactNode; team?: boolean }) {
  return <label className={team ? "quote-setting-choice quote-setting-choice--team" : "quote-setting-choice"}>
    <input className="sr-only" type="radio" name={name} value={value} checked={selected} onChange={onChange} />
    {children}
  </label>;
}
function TeamOption({ name, selected, onChange }: { name: string; selected: boolean; onChange: () => void }) {
  return <Option name={name} value="team" selected={selected} onChange={onChange} team>
    <Sparkles size={14} aria-hidden="true" className="text-ember" /><span>Team picks</span>
  </Option>;
}
