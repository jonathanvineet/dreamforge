export type FilamentColor = "black" | "white" | "grey" | "special";
export type CartColour = FilamentColor | "as_shown";
export type LayerHeight = "0.20mm" | "0.12mm" | "0.28mm";

export const FINISH_SURCHARGE = {
  "Standard Raw Print": 0,
  "Hand-Sanded & Smoothed": 90,
  "Primer Coated & Ready to Paint": 160,
};

export const MODEL_BUCKET = "website-order-models";
export const MAX_QUANTITY = 500;
export const MAX_CART_LINES = 20;
export const UUID_RE = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

export type CustomPrint =
  | { kind: "model"; filename: string; bytes: number; infill: number; estimateUnit: number | null; estimateGrams?: number; estimateHours?: number; source: "browser" | "slicer" | "review" }
  | { kind: "design"; brief: string; size: string; photo?: { filename: string; bytes: number } };

// A reference photo with a design idea: kept in the browser with the cart (like a model) and uploaded at checkout.
export const PHOTO_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"] as const;
export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;

/** The file a cart line carries to checkout (a model, or a design's photo), or null. */
export function cartUpload(item: { custom?: CustomPrint | null }): { filename: string; bytes: number } | null {
  if (item.custom?.kind === "model") return { filename: item.custom.filename, bytes: item.custom.bytes };
  if (item.custom?.kind === "design" && item.custom.photo) return item.custom.photo;
  return null;
}

export interface CartItem {
  productId: string;
  title: string;
  image: string | null;
  category: string;
  basePrice: number;
  dimensions: string | null;
  quantity: number;
  filamentColor: CartColour;
  specialColorNote: string;
  layerHeight: LayerHeight;
  postFinish: string;
  custom?: CustomPrint;
  lineTotal: number;
}

export function shopLineTotal(basePrice: number, finish: string, color: CartColour, quantity: number) {
  const fees: Record<string, number> = FINISH_SURCHARGE;
  return (basePrice + (fees[finish] ?? 0) + (color === "special" ? 60 : 0)) * quantity;
}

export function cartPrintDetails(item: CartItem) {
  if (item.filamentColor === "as_shown") return "As pictured";
  const colour = item.filamentColor === "special" ? `Custom colour${item.specialColorNote ? ` · ${item.specialColorNote}` : ""}` : item.filamentColor;
  return `${colour} · ${item.postFinish.replace("Standard Raw Print", "Raw finish")}`;
}

export function cartLinePrice(item: CartItem): number | null {
  if (!item.custom) return item.lineTotal;
  if (item.custom.kind === "design" || item.custom.estimateUnit === null) return null;
  return item.custom.estimateUnit * item.quantity;
}

export const shopShipping = (subtotal: number) => subtotal > 500 || subtotal === 0 ? 0 : 79;

/** ₹1,234 — usable on the server and in the browser (CartDrawer re-exports it). */
export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
