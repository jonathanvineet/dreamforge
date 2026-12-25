import Link from "next/link";
import type { Metadata } from "next";
import { whatsappLink } from "@/content/site";
import { customerCards } from "@/content/customers";
import { ForgeStory } from "@/components/landing/ForgeStory";
import { FeedbackCard } from "@/components/site/FeedbackCard";

// newly approved feedback shows up within five minutes
export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: "DreamForge — Software, electronics and fabrication, engineered in Chennai" },
  description: "DreamForge designs and builds business software, AI automation, electronics, robots and 3D-printed products in Chennai. From concept to completion.",
  alternates: { canonical: "/" },
};

const CHAPTERS = [
  {
    key: "dreamforge",
    title: "Not just developed. Engineered.",
    body: "Software, electronics, robotics and 3D fabrication, designed and built in Chennai, from the first sketch to a tested handover.",
    links: [{ href: "/contact", label: "Start a project", primary: true }, { href: "/quote", label: "Get a 3D print quote" }],
  },
  {
    key: "the forge",
    title: "Every project starts at the anvil.",
    body: "We understand the problem before we pick a technology. Then we design, build and test it in one workshop, and hand it over with the documents.",
    links: [{ href: "/about", label: "How we work" }, { href: "/services", label: "All six services" }],
  },
  {
    key: "hardware",
    title: "Circuits that report back.",
    body: "Circuit boards, firmware and sensors that watch and alert. Robots and drones, simulated on screen before they are built.",
    links: [{ href: "/services/electronics-iot", label: "Electronics & Smart Devices" }, { href: "/services/robotics-drones", label: "Robotics & Drones" }],
  },
  {
    key: "software",
    title: "Software your business runs on.",
    body: "Billing, stock, dashboards and customer apps, plus the AI automation that does the repetitive office work between them.",
    links: [{ href: "/services/software", label: "Business Software" }, { href: "/services/ai-automation", label: "AI & Smart Automation" }],
  },
  {
    key: "fabrication",
    title: "Printed layer by layer.",
    body: "CAD to the millimetre, then 3D printing and laser cutting in our own workshop, one piece or a few hundred.",
    links: [{ href: "/services/cad-product-design", label: "Product Design & 3D Modelling" }, { href: "/shop", label: "Shop the prints" }],
  },
  { key: "customers", title: "Who we’ve built for.", body: "", links: [] }, // its cards come from content/customers
  {
    key: "start",
    title: "Tell us what you need built.",
    body: "Send a few lines about the problem. We reply with questions, then a scoped proposal with the cost and timeline.",
    links: [{ href: "/contact", label: "Start a project", primary: true }, { href: whatsappLink(), label: "Message us on WhatsApp", ext: true }],
  },
];

const PRINTS = [
  { src: "/3DPrintPics/Lion.png", alt: "A faceted low-poly lion, 3D printed" },
  { src: "/3DPrintPics/headphonestand2.jpeg", alt: "A printed headphone stand holding headphones" },
  { src: "/3DPrintPics/Keysholder.jpeg", alt: "A hexagon key holder with keys" },
  { src: "/3DPrintPics/earingsholder.jpeg", alt: "A printed earring display stand" },
  { src: "/3DPrintPics/controllerholder.jpeg", alt: "A printed game controller holder" },
];

export default async function Home() {
  const customers = await customerCards();
  return (
    <>
      <ForgeStory chapters={CHAPTERS} customers={customers} />

      {/* the real work, after the story */}
      <section className="section bg-ground" aria-labelledby="prints-title">
        <div className="wrap grid gap-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 id="prints-title" className="h2">Out of the workshop this month.</h2>
            <Link href="/shop" className="link">See every print in the shop</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {PRINTS.map((p, i) => (
              <Link key={p.src} href="/shop" className={`photo-tile aspect-[3/4] overflow-hidden rounded-md bg-surface ${i === 4 ? "max-md:hidden" : ""}`}>
                <img src={p.src} alt={p.alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-ground pb-[var(--rhythm)]" aria-label="Give feedback">
        <div className="wrap"><FeedbackCard /></div>
      </section>
    </>
  );
}
