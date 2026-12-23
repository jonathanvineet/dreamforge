import { createClient } from "@supabase/supabase-js";

/** One card in the customers row. `words` is what the dots spell out; the rest is ordinary text under it. */
export interface CustomerCard { id: string; words: string; by?: string; detail?: string; rating?: number; action?: { href: string; label: string } }

// Real clients only. A customer's own words come from /feedback, never from here.
const CLIENTS: CustomerCard[] = [
  { id: "vme", words: "VME Precast Solutions", detail: "A company website that sets out their precast products, services and industrial experience." },
  { id: "oranthai", words: "Oranthai Words Worth", detail: "A company website for the book house and stationery business, so visitors can see what they offer." },
];
const ASK: CustomerCard = { id: "ask", words: "Worked with us? Your words go here.", action: { href: "/feedback", label: "Give feedback" } };

const shorten = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, text.lastIndexOf(" ", max - 1) > 40 ? text.lastIndexOf(" ", max - 1) : max - 1)}…`);

/** Clients, then the feedback we have approved (newest first), then the invitation to add yours. Server only. */
export async function customerCards(service?: string): Promise<CustomerCard[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  let said: CustomerCard[] = [];
  if (url && key) {
    try {
      const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      let query = supabase.from("website_feedback").select("id, name, organisation, rating, message").eq("published", true).eq("may_publish", true);
      if (service) query = query.eq("service", service);
      const { data, error } = await query.order("created_at", { ascending: false }).limit(6);
      if (error) throw error;
      said = (data ?? []).map((f) => {
        const words = shorten(f.message, 130);
        return { id: f.id, words, by: [f.name, f.organisation].filter(Boolean).join(", "), rating: f.rating, detail: words === f.message ? undefined : f.message };
      });
    } catch (error) {
      console.error("Published feedback is unavailable; showing clients only", error);
    }
  }
  return [...CLIENTS, ...said, ASK];
}
