// What a piece of feedback may contain. Shared by the form's API and its test, so it imports nothing.
export interface Feedback { id: string; name: string; organisation: string; email: string; service: string; rating: number; message: string; mayPublish: boolean }

export const FEEDBACK_MIN = 10;
export const FEEDBACK_MAX = 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reads an untrusted request body. Returns the feedback, or what to tell the sender. */
export function readFeedback(input: unknown, services: readonly string[]): { feedback: Feedback } | { problem: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { problem: "Invalid feedback." };
  const body = input as Record<string, unknown>;
  const text = (key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");
  const feedback: Feedback = {
    id: text("id"), name: text("name"), organisation: text("organisation"), email: text("email"), service: text("service"),
    rating: typeof body.rating === "number" ? body.rating : 0, message: text("message"), mayPublish: body.mayPublish === true,
  };
  if (!UUID.test(feedback.id)) return { problem: "Invalid feedback." };
  if (!Number.isInteger(feedback.rating) || feedback.rating < 1 || feedback.rating > 5) return { problem: "Please choose a rating from one to five." };
  if (feedback.message.length < FEEDBACK_MIN) return { problem: "Please tell us a little more about how it went." };
  if (feedback.message.length > FEEDBACK_MAX) return { problem: `Please keep it under ${FEEDBACK_MAX} characters.` };
  if (feedback.name.length < 2 || feedback.name.length > 100) return { problem: "Please enter your name." };
  if (feedback.organisation.length > 150) return { problem: "Please shorten the organisation name." };
  if (feedback.email && (feedback.email.length > 254 || !EMAIL.test(feedback.email))) return { problem: "That email address doesn't look right." };
  if (feedback.service && !services.includes(feedback.service)) return { problem: "Please check which service you chose." };
  return { feedback };
}
