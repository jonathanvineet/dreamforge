// Server only: the open orders in Supabase as the print queue (cached 30 s). Used by /api/queue and checkout.
import { createClient } from "@supabase/supabase-js";
import { queueFromRows, type QueueOrder } from "./schedule";

let cache: { at: number; queue: QueueOrder[] } | null = null;

export async function loadQueue(): Promise<QueueOrder[]> {
  if (cache && Date.now() - cache.at < 30_000) return cache.queue;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Queue lookup is not configured.");
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.from("orders").select("*").in("status", ["pending", "printing"]).limit(1000);
  if (error) throw error;
  cache = { at: Date.now(), queue: queueFromRows(data ?? []) };
  return cache.queue;
}

/** Forget the cached queue (an order was just added). */
export function dropQueueCache() { cache = null; }
