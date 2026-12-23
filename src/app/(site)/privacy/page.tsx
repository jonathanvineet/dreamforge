import type { Metadata } from "next";
import { SITE } from "@/content/site";
import { Legal } from "@/components/site/Legal";

export const metadata: Metadata = { title: "Privacy", description: "What DreamForge collects through this website, why, and how to have it removed.", alternates: { canonical: "/privacy" } };

// Review with a legal adviser before launch (brief §14).
export default function Privacy() {
  return (
    <Legal title="Privacy" updated="December 2026" sections={[
      { h: "What we collect", p: ["Only what you type into our forms: your name, phone number, email address, delivery address and the details of your project or order, plus any model file you upload for a quote.", "We don't use advertising trackers, and this site sets no analytics cookies."] },
      { h: "Why we use it", p: ["To reply to your enquiry, prepare a quote, make and deliver your order, and support what we delivered. We don't sell it or use it for unrelated marketing.", "Feedback you send us appears on this site, with your name and organisation, only if you tick the box that allows it. Write to us and we take it down."] },
      { h: "Where it is kept", p: ["Enquiries and orders are stored in our order system, hosted by Supabase. Notifications reach us by email through EmailJS. Uploaded models are sent to our quoting service to measure print time and material.", "If you message us on WhatsApp, Meta's terms apply to that conversation."] },
      { h: "How long", p: ["Order records are kept as long as accounting and warranty obligations require. Enquiries that don't become projects are deleted on request."] },
      { h: "Your choices", p: [`Write to ${SITE.email} to see, correct or delete what we hold about you. We answer within 30 days.`] },
    ]} />
  );
}
