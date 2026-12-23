import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { UUID_RE } from "@/lib/cart";
import { ENQUIRY_BUDGETS, ENQUIRY_EMAIL_RE, ENQUIRY_PHONE_RE, ENQUIRY_PROJECTS, ENQUIRY_STAGES, ENQUIRY_TOPICS, enquiryNotes, projectsOf, type EnquiryDetails } from "@/lib/enquiries";

class EnquiryError extends Error {}

function text(value: unknown, maximum: number) {
  const result = typeof value === "string" ? value.trim() : "";
  if (result.length > maximum) throw new EnquiryError("Please shorten the enquiry details.");
  return result;
}

function readEnquiry(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new EnquiryError("Invalid enquiry.");
  const body = input as Record<string, unknown>;
  const id = text(body.id, 36);
  const name = text(body.name, 100);
  const email = text(body.email, 254);
  const phone = text(body.phone, 18);
  if (!UUID_RE.test(id) || name.length < 2 || !ENQUIRY_EMAIL_RE.test(email) || (phone && !ENQUIRY_PHONE_RE.test(phone)) || body.consent !== true) {
    throw new EnquiryError("Check your contact details and consent before sending.");
  }
  const details: EnquiryDetails = {
    topic: text(body.topic, 60), project: text(body.project, 200), stage: text(body.stage, 80),
    organisation: text(body.organisation, 150), goal: text(body.goal, 3000), tools: text(body.tools, 500),
    budget: text(body.budget, 80), date: text(body.date, 150),
  };
  const topic = ENQUIRY_TOPICS.find((entry) => entry.value === details.topic);
  if (!topic || !projectsOf(details.project).every((entry) => ENQUIRY_PROJECTS[topic.value]?.includes(entry)) || (details.stage && !ENQUIRY_STAGES.includes(details.stage)) || (details.budget && !ENQUIRY_BUDGETS.includes(details.budget))) {
    throw new EnquiryError("Please check your questionnaire selections.");
  }
  if (!details.project && details.goal.length < 20) throw new EnquiryError("Choose a project type or tell us a little about your project.");
  return { id, name, email, phone, details, topic };
}

export async function POST(request: Request) {
  try {
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return NextResponse.json({ error: "Expected enquiry details." }, { status: 415 });
    const raw = await request.text();
    if (raw.length > 16_000) return NextResponse.json({ error: "The enquiry is too large." }, { status: 413 });
    let input: unknown;
    try { input = JSON.parse(raw); } catch { throw new EnquiryError("Invalid enquiry."); }
    const { id, name, email, phone, details, topic } = readEnquiry(input);
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) return NextResponse.json({ error: "The enquiry service is temporarily unavailable." }, { status: 503 });
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const row = {
      id, customer_name: name, customer_email: email, customer_phone: phone || null,
      type: "website_order", order_mode: "enquiry", status: "pending",
      item_description: `Project enquiry: ${topic.label}${details.project ? ` — ${details.project}` : ""}`,
      notes: enquiryNotes(details), quoted_price: 0,
    };
    let { error } = await supabase.from("orders").insert({ ...row, enquiry_details: details });
    // Existing ERP deployments can receive the same answers in notes until the additive migration is applied.
    if (error && ["PGRST204", "42703"].includes(error.code) && error.message.includes("enquiry_details")) {
      ({ error } = await supabase.from("orders").insert(row));
    }
    if (error) {
      if (error.code !== "23505") throw error;
      const { data } = await supabase.from("orders").select("id").eq("id", id).eq("type", "website_order").eq("order_mode", "enquiry").maybeSingle();
      if (!data) throw error;
      return NextResponse.json({ id, saved: true, duplicate: true });
    }
    return NextResponse.json({ id, saved: true });
  } catch (error) {
    if (error instanceof EnquiryError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Unable to save website enquiry", error);
    return NextResponse.json({ error: "Your enquiry could not be saved. Please try again." }, { status: 502 });
  }
}
