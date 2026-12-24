import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

/** PrintDesk calls this after publishing, hiding or deleting feedback, so the customer cards change now instead of at the
    pages' next timed refresh. It takes no input and only makes the pages re-read the database, so it needs no secret. */
export async function POST() {
  revalidatePath("/");
  revalidatePath("/services/software");
  return NextResponse.json({ refreshed: true }, { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" } });
}
