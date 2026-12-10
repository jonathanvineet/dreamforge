// Company facts used across every page. One place to change a contact or a link.
export const SITE = {
  name: "DreamForge",
  tagline: "Not just developed. Engineered.",
  line: "Custom software, AI, automation, electronics, robotics, CAD and fabrication. From concept to completion.",
  city: "Chennai, Tamil Nadu",
  email: "dreamforge3dprint@gmail.com",
  whatsapp: "918122714827",
  // Instagram / LinkedIn / GitHub: add the real URLs here when they are confirmed; the footer shows only those set.
  social: [] as { label: string; href: string }[],
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://dreamforge.example",
} as const;

export const whatsappLink = (text = "Hi DreamForge, I'd like to start a project.") =>
  `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;

// The delivery lifecycle (brief §5), shared by About and the service pages.
export const LIFECYCLE = [
  { stage: "Discovery", what: "Users, requirements, constraints and risks", evidence: "Requirements brief, acceptance criteria" },
  { stage: "Feasibility", what: "Scope, architecture, budget and technical risks", evidence: "Proposal, findings, stated assumptions" },
  { stage: "Design", what: "UI and UX, system architecture, data model, CAD or circuit design", evidence: "Wireframes, diagrams, design files" },
  { stage: "Development", what: "Implementation, version control and integration", evidence: "Working increments, milestone demos" },
  { stage: "Verification", what: "Functional, integration, regression and performance checks", evidence: "Test cases, results, issue log" },
  { stage: "Security and quality", what: "A security assessment or hardware inspection sized to the scope", evidence: "Findings, fixes, retest record" },
  { stage: "Acceptance", what: "Your review against the agreed requirements", evidence: "Acceptance record" },
  { stage: "Delivery", what: "Production setup or physical handover", evidence: "Deployment checklist, delivered product" },
  { stage: "Documentation", what: "User and admin guides, technical handover", evidence: "Manuals, architecture, source and design files" },
  { stage: "Support", what: "Defect warranty, monitoring and maintenance as agreed", evidence: "Support plan and a named contact" },
] as const;

export const VALUES = [
  { title: "Built for real use", text: "We build for the job it has to do every day, not for a demo that works once." },
  { title: "Requirements first", text: "We understand the problem before we pick a technology, and we write down what done means." },
  { title: "Security from the start", text: "Access control, testing and maintainability are part of the design, not a scan at the end." },
  { title: "Plain about trade-offs", text: "You hear the scope, cost, timeline and limits up front, and again when anything changes." },
  { title: "Checked against the brief", text: "Every deliverable is verified against acceptance criteria you signed off." },
  { title: "Made to be handed over", text: "Documented, with source and design files, so you or another team can carry it on." },
] as const;

export const AUDIENCES = [
  "Small businesses", "Manufacturers", "Startups", "Schools and colleges", "Researchers",
  "Architects and designers", "Retailers", "Event organisers", "Homeowners", "Individual makers",
] as const;
