// Packing a customer's file in the browser before it goes anywhere, so checkout uploads a small blob instead of the raw file.
//
//   models  STL / OBJ / STEP: an ASCII STL is rewritten as binary STL first (same triangles, ~5× smaller), then the
//           whole file is gzipped. 3MF is already a zip: sent as it is. Lossless: what staff and Batsy get back is the
//           same model.
//   photos  JPG / PNG / WebP: scaled down to PHOTO_MAX_SIDE on the long side and saved as JPEG (plenty for a
//           reference). HEIC most browsers can't decode: sent as it is (it's already small).
//
// Readers (PrintDesk's download, the workstation import that feeds Batsy's slicer) recognise a packed model by the
// gzip magic bytes (1f 8b) and unpack it, so the file name, path and everything else stay as they were.

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // what may leave the browser, after packing
export const PHOTO_MAX_SIDE = 2400;
const GZIP = [0x1f, 0x8b];

export interface Packed { blob: Blob; bytes: number; originalBytes: number; how: "gzip" | "jpeg" | "as-is" }

export function isGzip(head: Uint8Array) {
  return head.length >= 2 && head[0] === GZIP[0] && head[1] === GZIP[1];
}

/** gzip in the browser (and Node 18+). Returns null where CompressionStream isn't available. */
export async function gzip(data: Blob): Promise<Blob | null> {
  if (typeof CompressionStream === "undefined") return null;
  const stream = data.stream().pipeThrough(new CompressionStream("gzip"));
  return new Response(stream).blob();
}

export async function gunzip(data: Blob): Promise<Blob> {
  return new Response(data.stream().pipeThrough(new DecompressionStream("gzip"))).blob();
}

/** An ASCII STL as binary STL, or null if it isn't ASCII STL (binary STLs, or text that doesn't parse). */
export function asciiStlToBinary(text: string): Uint8Array<ArrayBuffer> | null {
  if (!/^\s*solid\b/i.test(text) || !/\bfacet\b/i.test(text)) return null;
  const num = "([-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][-+]?\\d+)?)";
  const facet = new RegExp(`facet\\s+normal\\s+${num}\\s+${num}\\s+${num}\\s+outer\\s+loop\\s+vertex\\s+${num}\\s+${num}\\s+${num}\\s+vertex\\s+${num}\\s+${num}\\s+${num}\\s+vertex\\s+${num}\\s+${num}\\s+${num}\\s+endloop\\s+endfacet`, "gi");
  const values: number[] = [];
  for (const m of text.matchAll(facet)) for (let i = 1; i <= 12; i++) values.push(Number(m[i]));
  const count = values.length / 12;
  if (!count || (text.match(/\bendfacet\b/gi)?.length ?? 0) !== count) return null; // something didn't parse: keep the original
  const out = new Uint8Array(84 + count * 50);
  const view = new DataView(out.buffer);
  out.set(new TextEncoder().encode("DreamForge packed binary STL".padEnd(80, " ")), 0);
  view.setUint32(80, count, true);
  for (let t = 0; t < count; t++) for (let i = 0; i < 12; i++) view.setFloat32(84 + t * 50 + i * 4, values[t * 12 + i], true);
  return out;
}

/** A model file, packed. Never bigger than the original. */
export async function packModel(file: File): Promise<Packed> {
  const original = { blob: file as Blob, bytes: file.size, originalBytes: file.size, how: "as-is" as const };
  const name = file.name.toLowerCase();
  if (name.endsWith(".3mf")) return original; // already a zip
  let source: Blob = file;
  if (name.endsWith(".stl")) {
    const head = new Uint8Array(await file.slice(0, 512).arrayBuffer());
    if (/^\s*solid\b/i.test(new TextDecoder().decode(head)) && file.size <= 200 * 1024 * 1024) {
      const binary = asciiStlToBinary(await file.text());
      if (binary) source = new Blob([binary]);
    }
  }
  const packed = await gzip(source);
  return packed && packed.size < file.size ? { blob: packed, bytes: packed.size, originalBytes: file.size, how: "gzip" } : original;
}

/** A reference photo, scaled down to a sensible JPEG. Browsers that can't decode it (HEIC) send it as it is. */
export async function packPhoto(file: File): Promise<Packed> {
  const original = { blob: file as Blob, bytes: file.size, originalBytes: file.size, how: "as-is" as const };
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
    const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale)), h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return original;
    ctx.fillStyle = "#fff"; // transparent PNGs on white, not black
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    return jpeg && jpeg.size < file.size ? { blob: jpeg, bytes: jpeg.size, originalBytes: file.size, how: "jpeg" } : original;
  } catch {
    return original; // HEIC and friends
  }
}
