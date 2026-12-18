import { NextResponse } from "next/server";
import { loadQueue } from "@/lib/queue";
import { estimate } from "@/lib/schedule";

// GET /api/queue?hours=3[&earliest=YYYY-MM-DD] -> when a new order of that many print hours would be ready, and the
// soonest "need it by" date the queue can promise. Only totals leave the server, never other customers' orders.

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const hours = Math.min(Math.max(Number(params.get("hours")) || 0, 0), 2_000);
  const earliest = /^\d{4}-\d{2}-\d{2}$/.test(params.get("earliest") ?? "") ? params.get("earliest") : null;
  try {
    return NextResponse.json(estimate(await loadQueue(), hours, Date.now(), earliest), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Queue estimate failed", error);
    return NextResponse.json({ error: "Wait times are unavailable right now." }, { status: 503 });
  }
}
