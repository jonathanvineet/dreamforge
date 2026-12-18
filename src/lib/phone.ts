// A customer's WhatsApp number. Batsy messages the customer on WhatsApp when the order lands and when it's confirmed,
// so checkout takes only a real Indian mobile number: 10 digits starting 6–9. "+91", "91" or a leading "0" in front,
// spaces, dashes, dots and brackets are fine and are dropped. Used by the checkout form (browser) and /api/orders
// (server), so both say the same thing.

export const PHONE_HINT = "Enter your 10-digit WhatsApp number, like 98765 43210.";

/** The 10-digit mobile number, or null when it isn't one. */
export function mobileDigits(raw: string): string | null {
  const text = String(raw ?? "").trim();
  if (!text || /[^\d\s+().-]/.test(text) || (text.match(/\+/g) ?? []).length > 1 || (text.includes("+") && !text.startsWith("+"))) return null;
  let digits = text.replace(/\D/g, "");
  if (text.startsWith("+")) {
    if (!digits.startsWith("91") || digits.length !== 12) return null; // +<country>: only India
    digits = digits.slice(2);
  } else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** "+91 98765 43210" (what's stored on the order and shown back), or null when it isn't a mobile number. */
export function formatMobile(raw: string): string | null {
  const d = mobileDigits(raw);
  return d ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : null;
}
