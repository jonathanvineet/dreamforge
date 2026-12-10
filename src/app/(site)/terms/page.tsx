import type { Metadata } from "next";
import { SITE } from "@/content/site";
import { Legal } from "@/components/site/Legal";

export const metadata: Metadata = { title: "Terms", description: "How DreamForge quotes, takes payment, delivers and supports projects and orders.", alternates: { canonical: "/terms" } };

// Review with a legal adviser before launch (brief §14).
export default function Terms() {
  return (
    <Legal title="Terms" updated="December 2026" sections={[
      { h: "Quotes", p: ["Prices shown on the quote page are preliminary estimates. A price is confirmed only after we review the model or the requirements, and a confirmed quote states how long it is valid."] },
      { h: "Projects", p: ["Engineering projects run on a written proposal that sets out the scope, the deliverables, the acceptance criteria, the timeline, the payment milestones and the support terms. Changes to scope are agreed in writing before they are built."] },
      { h: "Payment", p: ["Shop orders and prints are paid once we confirm the price. Projects are paid in the milestones named in the proposal."] },
      { h: "Ownership", p: ["Who owns the source code, design files and other work, and which third-party licences apply, is written into each proposal before work starts."] },
      { h: "Custom products and returns", p: ["Printed parts are made to order, so they can't be returned for a change of mind. If a part arrives damaged or doesn't match what was confirmed, tell us within 7 days with a photo and we will reprint or refund it."] },
      { h: "Use of printed parts", p: ["Printed parts are not certified for food contact, medical use or safety-critical loads unless a proposal says otherwise in writing. Figures based on characters or brands are made only where the design licence allows."] },
      { h: "Contact", p: [`Questions about these terms: ${SITE.email}.`] },
    ]} />
  );
}
