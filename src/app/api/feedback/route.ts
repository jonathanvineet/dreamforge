import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { SERVICES } from "@/content/services";
import { readFeedback } from "@/lib/feedback";

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return NextResponse.json({ error: "Expected feedback." }, { status: 415 });
  const raw = await request.text();
  if (raw.length > 8_000) return NextResponse.json({ error: "Please shorten your feedback." }, { status: 413 });
  let input: unknown;
  try { input = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid feedback." }, { status: 400 }); }
  const result = readFeedback(input, SERVICES.map((s) => s.slug));
  if ("problem" in result) return NextResponse.json({ error: result.problem }, { status: 400 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "Feedback can't be saved right now." }, { status: 503 });
  const { id, name, organisation, email, service, rating, message, mayPublish } = result.feedback;
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await supabase.from("website_feedback").insert({
      id, name, organisation: organisation || null, email: email || null, service: service || null, rating, message, may_publish: mayPublish,
    });
    // the same id again is the same person retrying after a lost reply
    if (error && error.code !== "23505") throw error;
    return NextResponse.json({ id, saved: true, duplicate: !!error });
  } catch (error) {
    console.error("Unable to save feedback", error);
    return NextResponse.json({ error: "Your feedback could not be saved." }, { status: 502 });
  }
}
