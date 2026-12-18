import { MAX_FILE_SIZE_BYTES } from "@/lib/fileValidator";
import { quoteApiOrigin } from "@/lib/quoteApi";

// Keep the upstream fixed by the deployment. The browser supplies only the model and print settings.
export async function POST(request: Request) {
  const configured = quoteApiOrigin(process.env.NEXT_PUBLIC_QUOTE_API_URL);
  if (!configured) return Response.json({ success: false }, { status: 503 });

  const contentType = request.headers.get("content-type");
  if (!contentType?.startsWith("multipart/form-data;") || !request.body) {
    return Response.json({ success: false }, { status: 415 });
  }
  const maxBytes = MAX_FILE_SIZE_BYTES + 64 * 1024;
  const declared = Number(request.headers.get("content-length"));
  if (declared > maxBytes) return Response.json({ success: false }, { status: 413 });

  let bytes = 0;
  let tooLarge = false;
  const body = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      if (bytes > maxBytes) {
        tooLarge = true;
        controller.error(new Error("Model upload too large"));
        return;
      }
      controller.enqueue(chunk);
    },
  }));

  try {
    const upstream = new URL("/api/quote/slice", configured);
    const options: RequestInit & { duplex: "half" } = {
      method: "POST", duplex: "half", body, headers: { "Content-Type": contentType }, redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(145_000)]),
    };
    const response = await fetch(upstream, options);
    const headers = new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store" });
    const retryAfter = response.headers.get("Retry-After");
    if (retryAfter) headers.set("Retry-After", retryAfter);
    return new Response(response.body, { status: response.status, headers });
  } catch {
    return Response.json({ success: false }, { status: tooLarge ? 413 : 502 });
  }
}
