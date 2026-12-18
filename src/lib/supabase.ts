import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Created on first use, in the browser, so pages still prerender without the keys.
// Uses the anon/publishable key: RLS on the database enforces what it may read and insert.
let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY).");
  }
  client = createClient(url, key);
  return client;
}

/**
 * Uploads to a Storage signed upload URL (from createSignedUploadUrl) and reports progress.
 * Same request as supabase-js `uploadToSignedUrl`, sent over XHR because fetch has no upload progress.
 */
export function uploadToSignedUrlWithProgress(bucket: string, path: string, token: string, file: Blob, onProgress: (loaded: number) => void) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!base || !key) return Promise.reject(new Error("Storage is not configured."));
  const encoded = [bucket, ...path.split("/")].map(encodeURIComponent).join("/");
  const url = `${base.replace(/\/+$/, "")}/storage/v1/object/upload/sign/${encoded}?token=${encodeURIComponent(token)}`;
  const body = new FormData();
  body.append("cacheControl", "3600");
  body.append("", file);
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("apikey", key);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (event) => onProgress(event.lengthComputable ? Math.min(event.loaded, file.size) : 0);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)));
    xhr.onerror = () => reject(new Error("Upload failed"));
    xhr.onabort = () => reject(new Error("Upload cancelled"));
    xhr.send(body);
  });
}
