import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { FINISH_SURCHARGE, TEAM_SETTINGS, type TeamSetting, MAX_CART_LINES, MAX_PHOTO_BYTES, MAX_QUANTITY, MODEL_BUCKET, PHOTO_EXTENSIONS, shopLineTotal, shopShipping, UUID_RE, type CartColour } from "@/lib/cart";
import { ALLOWED_EXTENSIONS, sanitizeFilename } from "@/lib/fileValidator";
import { MAX_UPLOAD_BYTES } from "@/lib/packFile";
import { formatMobile, PHONE_HINT } from "@/lib/phone";
import { dropQueueCache, loadQueue } from "@/lib/queue";
import { cartHours, checkDates, prettyDay } from "@/lib/schedule";

class OrderError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new OrderError("Invalid order details.");
  return value as Record<string, unknown>;
}

function text(value: unknown, max: number, min = 0) {
  const result = typeof value === "string" ? value.trim() : "";
  if (result.length < min || result.length > max) throw new OrderError("Check the length of the order details.");
  return result;
}

function integer(value: unknown, min: number, max: number) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) throw new OrderError("Invalid order quantity or model details.");
  return value;
}

function uuid(value: unknown) {
  if (typeof value !== "string" || !UUID_RE.test(value)) throw new OrderError("Invalid cart reference.");
  return value.toLowerCase();
}

function readOrder(input: unknown) {
  const body = record(input);
  const id = uuid(body.id);
  const contact = record(body.contact);
  const name = text(contact.name, 100, 2);
  const phone = formatMobile(text(contact.phone, 30));
  if (!phone) throw new OrderError(PHONE_HINT);
  const email = text(contact.email, 254);
  const street = text(contact.street, 300);
  const city = text(contact.city, 100);
  const pin = text(contact.pin, 6);
  const notes = text(contact.notes, 1000);
  const due = text(contact.due, 10) || null;          // "need it by" (YYYY-MM-DD), checked against the queue on submit
  const earliest = text(contact.earliest, 10) || null; // "deliver no earlier than"
  if ((email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || (pin && !/^\d{6}$/.test(pin))) {
    throw new OrderError("Check your email and PIN code.");
  }
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > MAX_CART_LINES) throw new OrderError(`Orders can have 1 to ${MAX_CART_LINES} items.`);

  const items = body.items.map((entry: unknown) => {
    const line = record(entry);
    const lineId = uuid(line.productId);
    const quantity = integer(line.quantity, 1, MAX_QUANTITY);
    const colour = text(line.filamentColor, 10, 1);
    const finish = text(line.postFinish, 60, 1);
    const layer = text(line.layerHeight, 8, 1);
    const catalogueAppearance = colour === "as_shown" && line.custom === undefined && finish === "Standard Raw Print";
    if ((!catalogueAppearance && !["black", "white", "grey", "special"].includes(colour)) || !Object.prototype.hasOwnProperty.call(FINISH_SURCHARGE, finish) || !["0.12mm", "0.20mm", "0.28mm"].includes(layer)) {
      throw new OrderError("Check the print settings in your cart.");
    }
    const colourNote = text(line.specialColorNote, 140);
    const options = { lineId, quantity, colour: colour as CartColour, colourNote, finish, layer };
    if (line.custom === undefined) return { ...options, kind: "shop" as const, team: [] as TeamSetting[] };
    const custom = record(line.custom);
    // Settings left to the workshop ("Let our team decide"): the line still carries the house defaults for pricing.
    if (custom.team !== undefined && (!Array.isArray(custom.team) || custom.team.length > TEAM_SETTINGS.length
      || custom.team.some((key) => !TEAM_SETTINGS.includes(key as TeamSetting)))) throw new OrderError("Check the print settings in your cart.");
    const team = [...new Set((custom.team ?? []) as TeamSetting[])];
    if (custom.kind === "design") {
      let file: { filename: string; bytes: number; path: string } | null = null;
      if (custom.photo !== undefined) {  // a reference photo, uploaded at checkout like a model
        const photo = record(custom.photo);
        const filename = sanitizeFilename(text(photo.filename, 100, 1));
        const extension = filename.slice(filename.lastIndexOf(".")).toLowerCase();
        if (!PHOTO_EXTENSIONS.some((format) => format === extension)) throw new OrderError("The reference photo couldn’t be read. Remove it from the item and add it again.");
        file = { filename, bytes: integer(photo.bytes, 1, MAX_PHOTO_BYTES), path: `${id}/${lineId}${extension}` };
      }
      return { ...options, team, kind: "design" as const, brief: text(custom.brief, 2000, 20), size: text(custom.size, 150), file };
    }
    if (custom.kind !== "model") throw new OrderError("Invalid custom print.");
    const filename = sanitizeFilename(text(custom.filename, 100, 1));
    const extension = filename.slice(filename.lastIndexOf(".")).toLowerCase();
    if (!ALLOWED_EXTENSIONS.some((format) => format === extension)) throw new OrderError("Unsupported model format.");
    const bytes = integer(custom.bytes, 1, MAX_UPLOAD_BYTES);  // the packed size: what is actually uploaded
    const infill = integer(custom.infill, 15, 100);
    if (![15, 20, 50, 100].includes(infill)) throw new OrderError("Invalid infill.");
    const estimate = custom.estimateUnit !== null && custom.estimateUnit !== undefined
      ? integer(custom.estimateUnit, 0, 10_000_000) : null;
    const source = custom.source === "slicer" ? "slicer" : "browser";
    const metric = (value: unknown, max: number) =>
      typeof value === "number" && Number.isFinite(value) && value > 0 && value <= max ? value : null;
    const estimateGrams = metric(custom.estimateGrams, 1_000_000);
    const estimateHours = metric(custom.estimateHours, 100_000);
    const path = `${id}/${lineId}${extension}`;
    return { ...options, team, kind: "model" as const, filename, bytes, infill, estimate, source, estimateGrams, estimateHours, path, file: { filename, bytes, path } };
  });
  if (new Set(items.map((item) => item.lineId)).size !== items.length) throw new OrderError("The cart contains duplicate items.");
  return { id, contact: { name, phone, email, street, city, pin, notes, due, earliest }, items, action: body.action };
}

export async function POST(request: Request) {
  try {
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      throw new OrderError("Checkout expects JSON order details.", 415);
    }
    const raw = await request.text();
    if (raw.length > 80_000) throw new OrderError("The order is too large.", 413);
    let input: unknown;
    try { input = JSON.parse(raw); } catch { throw new OrderError("Invalid order details."); }
    const { id, contact, items, action } = readOrder(input);
    if (action !== "prepare" && action !== "submit") throw new OrderError("Invalid checkout step.");
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new OrderError("Checkout is temporarily unavailable. Please try again later.", 503);
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: existing, error: lookupError } = await supabase.from("orders").select("id").eq("id", id)
      .eq("type", "website_order").eq("order_mode", "cart").maybeSingle();
    if (lookupError) throw lookupError;
    if (existing) return NextResponse.json({ id, placed: true });

    const shopItems = items.filter((item) => item.kind === "shop");
    const products = new Map<string, { title: string; base_price: number | null }>();
    if (shopItems.length) {
      const { data, error } = await supabase.from("dreamforge_products").select("id,title,base_price")
        .in("id", shopItems.map((item) => item.lineId)).eq("is_available", true);
      if (error) throw error;
      for (const product of data) products.set(product.id, product);
      if (shopItems.some((item) => !products.has(item.lineId))) throw new OrderError("A shop item is no longer available. Remove it and try again.", 409);
    }

    const bucket = supabase.storage.from(MODEL_BUCKET);
    const uploads: { id: string; path: string; token: string }[] = [];
    for (const item of items) {
      const upload = item.kind === "shop" ? null : item.file;  // a model, or a design's reference photo
      if (!upload) continue;
      const { data: file, error } = await bucket.info(upload.path);
      if (file) {
        if (Number(file.size ?? file.metadata?.size) !== upload.bytes) throw new OrderError(`The saved copy of ${upload.filename} has a different size. Add it again.`, 409);
        continue;
      }
      if (error) {
        const code = "code" in error ? error.code : undefined;
        const missing = code === "NoSuchKey" || (!code && "status" in error && Number(error.status) === 404)
          || ("statusCode" in error && String(error.statusCode) === "404" && code !== "NoSuchBucket");
        if (!missing) throw error;
      }
      if (action === "submit") throw new OrderError(`Upload ${upload.filename} before submitting the order.`, 409);
      const signed = await bucket.createSignedUploadUrl(upload.path);
      if (signed.error) throw signed.error;
      uploads.push({ id: item.lineId, path: upload.path, token: signed.data.token });
    }
    const hours = cartHours(items.map((item) => ({ quantity: item.quantity, hours: item.kind === "model" ? item.estimateHours : null })));
    if (contact.due || contact.earliest) {  // before anything is uploaded, and again on submit (the queue may have moved)
      const problem = checkDates(await loadQueue(), hours, contact.due, contact.earliest);
      if (problem) throw new OrderError(problem, 409);
    }
    if (action === "prepare") return NextResponse.json({ uploads });

    let subtotal = 0;
    let needsReview = false;
    const lines = items.map((item) => {
      const picks = (key: TeamSetting) => item.team.includes(key);  // "team picks …" where the customer left it to us
      const colour = picks("colour") ? "team picks colour" : item.colour === "special" ? `custom colour${item.colourNote ? ` (${item.colourNote})` : ""}` : item.colour;
      const settings = `PLA, ${colour}, ${picks("layer") ? "team picks layer" : item.layer}, ${picks("finish") ? "team picks finish" : item.finish}`;
      if (item.kind === "model") {
        needsReview = true;
        const estimate = item.estimate === null ? "" : `\nWebsite estimate: ₹${item.estimate * item.quantity} (${item.source}, before shipping, pending verification)`;
        const metrics = item.estimate !== null && item.estimateGrams !== null && item.estimateHours !== null
          ? `\nWebsite metrics: ${(item.estimateGrams * item.quantity).toFixed(2)} g, ${(item.estimateHours * item.quantity).toFixed(2)} h` : "";
        return `${item.quantity} × ${item.filename} (${settings}, ${picks("infill") ? "team picks infill" : `${item.infill}% infill`})\nModel file: ${MODEL_BUCKET}/${item.path}${estimate}${metrics}`;
      }
      if (item.kind === "design") {
        needsReview = true;
        return `${item.quantity} × Custom design (${colour})\n${item.brief}${item.size ? `\nSize: ${item.size}` : ""}${item.file ? `\nReference photo: ${MODEL_BUCKET}/${item.file.path}` : ""}`;
      }
      const product = products.get(item.lineId)!;
      if (product.base_price == null) needsReview = true;
      else subtotal += shopLineTotal(product.base_price, item.finish, item.colour, item.quantity);
      return `${item.quantity} × ${product.title} (${item.colour === "as_shown" ? "as pictured" : settings}) [${item.lineId}]`;
    });
    const dates = [contact.due && `Need it by ${prettyDay(contact.due)}`, contact.earliest && `Deliver no earlier than ${prettyDay(contact.earliest)}`].filter(Boolean).join(". ");
    const row = {
      id, type: "website_order", order_mode: "cart", status: "pending", print_hours: hours,
      due_date: contact.due, earliest_date: contact.earliest,
      customer_name: contact.name, customer_phone: contact.phone, customer_email: contact.email || null,
      delivery_address: [contact.street, contact.city, contact.pin && `PIN ${contact.pin}`].filter(Boolean).join(", ") || null,
      item_description: lines.map((line) => line.split("\n")[0]).join("\n"),
      notes: [contact.notes, dates, needsReview ? `Price pending review. Priced shop items subtotal: ₹${subtotal}.` : "", ...lines].filter(Boolean).join("\n\n"),
      quoted_price: needsReview ? 0 : subtotal + shopShipping(subtotal),
    };
    let { error: insertError } = await supabase.from("orders").insert(row);
    if (insertError && /earliest_date/.test(insertError.message)) {  // migration not run yet: the date is still in the notes
      const { earliest_date: _skip, ...rest } = row;
      ({ error: insertError } = await supabase.from("orders").insert(rest));
    }
    dropQueueCache();
    if (insertError) {
      const { data: saved } = await supabase.from("orders").select("id").eq("id", id).eq("type", "website_order").eq("order_mode", "cart").maybeSingle();
      if (!saved) throw insertError;
    }
    return NextResponse.json({ id, placed: true });
  } catch (error) {
    if (error instanceof OrderError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Could not save website order", error);
    return NextResponse.json({ error: "The order could not be confirmed. Your cart has been saved. Please try again." }, { status: 502 });
  }
}
