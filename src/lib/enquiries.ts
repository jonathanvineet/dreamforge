import { SERVICES } from "@/content/services";

export const ENQUIRY_TOPICS = [
  ...SERVICES.map((service) => ({ value: service.slug, label: service.name })),
  { value: "integrated", label: "A product that needs several of these" },
  { value: "training", label: "Training or a workshop" },
  { value: "unsure", label: "Not sure yet" },
];

export const ENQUIRY_PROJECTS: Record<string, string[]> = {
  software: ["Website or online store", "Internal business tool", "ERP, CRM or billing", "Mobile or web app", "Improve an existing system", "Other / not sure"],
  "ai-automation": ["AI assistant or chatbot", "Automate repetitive work", "Document or data processing", "Computer vision", "Other / not sure"],
  "electronics-iot": ["PCB or embedded device", "Sensor or monitoring system", "Smart home or IoT", "Other / not sure"],
  "robotics-drones": ["Robot prototype", "Simulation or robot software", "Drone project", "Other / not sure"],
  "cad-product-design": ["3D model or drawing", "Product or enclosure design", "Prototype and fit test", "Other / not sure"],
  fabrication: ["Custom 3D print", "Design and print", "Bulk products or gifts", "Laser cutting or engraving", "Other / not sure"],
  integrated: ["Hardware and software", "Connected product", "Prototype to production", "Other / not sure"],
  training: ["School or college workshop", "Team training", "Other / not sure"],
  unsure: ["New project", "Improve something existing", "Explore an idea", "Other / not sure"],
};

/** A software brief can hold several project types; they travel as one string. */
export const PROJECT_JOIN = " + ";
export const projectsOf = (project: string) => (project ? project.split(PROJECT_JOIN) : []);

export const ENQUIRY_STAGES = ["Just an idea", "Requirements ready", "Existing system or prototype", "Ready to start"];
export const ENQUIRY_BUDGETS = ["Under ₹50,000", "₹50,000 to ₹2 lakh", "₹2 to ₹10 lakh", "Over ₹10 lakh", "Not sure"];
export const ENQUIRY_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const ENQUIRY_PHONE_RE = /^[+()\d\s-]{8,18}$/;

export interface EnquiryDetails {
  topic: string;
  project: string;
  stage: string;
  organisation: string;
  goal: string;
  tools: string;
  budget: string;
  date: string;
}

export function enquiryNotes(details: EnquiryDetails) {
  const label = ENQUIRY_TOPICS.find((topic) => topic.value === details.topic)?.label ?? "Not sure yet";
  return [
    ["Service", label], ["Project type", details.project], ["Current stage", details.stage],
    ["Organisation", details.organisation], ["Project brief", details.goal], ["Existing tools", details.tools],
    ["Budget", details.budget], ["Target date", details.date],
  ].filter(([, value]) => value).map(([key, value]) => `${key}: ${value}`).join("\n");
}
