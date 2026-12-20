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

// Settings a customer leaves to the workshop ("Let our team decide"). The line still carries the house defaults
// (black, 20% infill, 0.20 mm, raw finish) so the instant estimate works; the order says the team picks these.
export const TEAM_SETTINGS = ["colour", "infill", "layer", "finish"] as const;
export type TeamSetting = typeof TEAM_SETTINGS[number];
export const TEAM_LABEL: Record<TeamSetting, string> = { colour: "colour", infill: "infill", layer: "layer height", finish: "finish" };

export type CustomPrint =
  | { kind: "model"; filename: string; bytes: number; originalBytes?: number; infill: number; estimateUnit: number | null; estimateGrams?: number; estimateHours?: number; source: "browser" | "slicer" | "review"; team?: TeamSetting[] }
  | { kind: "design"; brief: string; size: string; photo?: { filename: string; bytes: number }; team?: TeamSetting[] };

/** "Team picks colour, infill and finish", or "" when the customer chose everything. */
export function teamPicksText(team: readonly TeamSetting[] | undefined): string {
  const names = TEAM_SETTINGS.filter((key) => team?.includes(key)).map((key) => TEAM_LABEL[key]);
  if (!names.length) return "";
  return `Team picks ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`}`;
}

// A reference photo with a design idea: kept in the browser with the cart (like a model) and uploaded at checkout.
// No fuss for the customer: any photo is taken. Ones the browser can read are scaled down to a JPEG before upload
// (src/lib/packFile.ts); the rest go as they are, up to the storage bucket's own limit.
export const PHOTO_EXTENSIONS = [".jpg", ".jpeg", ".jfif", ".png", ".webp", ".gif", ".avif", ".bmp", ".tif", ".tiff", ".heic", ".heif"] as const;
export const MAX_PHOTO_BYTES = 50 * 1024 * 1024; // = the website-order-models bucket's file_size_limit
const PHOTO_TYPES: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif",
  "image/avif": ".avif", "image/bmp": ".bmp", "image/tiff": ".tif", "image/heic": ".heic", "image/heif": ".heif" };

/** Is this a photo? By its type, or its name (phones often send HEIC with no type). */
export function isPhoto(file: { name: string; type: string }) {
  return file.type.startsWith("image/") || PHOTO_EXTENSIONS.some((extension) => file.name.toLowerCase().endsWith(extension));
}

/** The name a photo is stored under: .jpg when it was turned into a JPEG, else its own extension (or one from its type). */
export function photoFilename(name: string, type: string, jpeg: boolean): string {
  const base = name.replace(/\.[a-z0-9]{1,5}$/i, "") || "photo";
  if (jpeg) return `${base}.jpg`;
  const own = name.toLowerCase().match(/\.[a-z0-9]{1,5}$/)?.[0];
  return own && PHOTO_EXTENSIONS.some((extension) => extension === own) ? `${base}${own}` : `${base}${PHOTO_TYPES[type] ?? ".jpg"}`;
}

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
  const team = item.custom?.team ?? [];
  const colour = team.includes("colour") ? "" : item.filamentColor === "special" ? `Custom colour${item.specialColorNote ? ` · ${item.specialColorNote}` : ""}` : item.filamentColor;
  const finish = team.includes("finish") || item.custom?.kind === "design" ? "" : item.postFinish.replace("Standard Raw Print", "Raw finish");
  return [colour, finish, teamPicksText(team)].filter(Boolean).join(" · ");
}

export function cartLinePrice(item: CartItem): number | null {
  if (!item.custom) return item.lineTotal;
  if (item.custom.kind === "design" || item.custom.estimateUnit === null) return null;
  return item.custom.estimateUnit * item.quantity;
}

export const shopShipping = (subtotal: number) => subtotal > 500 || subtotal === 0 ? 0 : 79;

/** ₹1,234 — usable on the server and in the browser (CartDrawer re-exports it). */
export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
