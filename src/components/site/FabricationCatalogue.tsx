import Image from "next/image";
import Link from "next/link";
import { Arrow, SectionHead } from "@/components/site/ui";

const CATEGORIES = [
  {
    index: "01",
    title: "3D Printing & Prototyping",
    description:
      "Turn a model into a physical part, from a one-off prototype and fit-check to functional components and small production runs.",
    image: {
      src: "/assets/img/own-cat-700.jpg",
      alt: "A low-poly 3D-printed cat made in the DreamForge workshop",
      width: 436,
      height: 700,
      fit: "contain",
      caption: "Workshop-made 3D print",
    },
    example:
      "Workshop-made example: a low-poly printed cat photographed in the DreamForge workshop. It shows a finished print, not a client commission.",
    capabilities: [
      { title: "Prototypes & Fit-Checks", description: "Print models to check form, fit and assembly before moving to a final part." },
      { title: "Functional Parts & Enclosures", description: "Produce brackets, mounts, housings, replacement parts and electronic enclosures." },
      { title: "FDM Materials", description: "Print with available materials including PLA, PETG and TPU, selected for the part and its intended use." },
      { title: "Print-Ready File Review", description: "Review geometry, supports and tolerances before confirming a production quote." },
      { title: "Single Parts & Small Batches", description: "Order an individual part or request a quote for a repeat or low-volume batch." },
    ],
    action: "Upload a model",
    href: "/quote",
  },
  {
    index: "02",
    title: "Laser Cutting & Engraving",
    description:
      "Create cut and engraved parts for panels, signs, display pieces and models using the materials and services listed in our fabrication offering.",
    image: {
      src: "/assets/img/photo-f57698780-960.jpg",
      alt: "A CNC laser cutting head working over a sheet of material",
      width: 960,
      height: 640,
      fit: "cover",
      caption: "Laser cutting reference · Adaeuper · CC BY-SA 4.0",
      credit: "https://commons.wikimedia.org/wiki/File:Laser_CNC_Cutting_Head.jpg",
    },
    example:
      "The laser-cutting photo is a stock process reference, not a photograph of the DreamForge workshop.",
    capabilities: [
      { title: "Acrylic & Wood Cutting", description: "Cut shapes, panels, templates and model parts from acrylic and wood." },
      { title: "Engraving & Signage", description: "Add engraved details to signage, labels and display pieces." },
      { title: "Display Stands & Panels", description: "Prepare cut components for product displays, stands and enclosures." },
      { title: "Templates & Model Parts", description: "Produce flat-pack components, architectural model parts and workshop templates." },
    ],
    action: "Ask about laser cutting",
    href: "/contact?service=fabrication",
  },
  {
    index: "03",
    title: "Finishing, Assembly & Small Batches",
    description:
      "Get parts cleaned and checked, with finishing, assembly, packaging and repeat production arranged to match the order.",
    image: {
      src: "/assets/img/own-keysholder-700.jpg",
      alt: "A finished 3D-printed geometric key holder displayed with keys",
      width: 700,
      height: 525,
      fit: "cover",
      caption: "Workshop-made printed product",
    },
    example:
      "Workshop-made key holder shown as a printed product example, not as a custom client order.",
    capabilities: [
      { title: "Cleaned & Checked Parts", description: "Printed or cut parts are cleaned and checked before handover." },
      { title: "Sanding & Priming", description: "Surface finishing is available when included in the order." },
      { title: "Assembly", description: "Have components assembled as part of the requested finishing work." },
      { title: "Repeat & Low-Volume Runs", description: "Request a batch quote based on quantity, capacity and finish." },
      { title: "Packaging & Handover", description: "Parts can be packed and shipped or prepared for workshop pickup." },
    ],
    action: "Request a batch quote",
    href: "/contact?service=fabrication",
  },
] as const;

export function FabricationCatalogue({ tools }: { tools: readonly string[] }) {
  return (
    <section className="section fabrication-catalogue relative z-[1]" aria-label="3D printing, laser cutting and fabrication services">
      <div className="wrap grid gap-12">
        <SectionHead
          eyebrow="Digital Fabrication"
          title="From First Prototype to Finished Part."
          lead="3D printing, laser cutting and finishing for prototypes, functional parts, personal projects and small batches, made in our Chennai workshop."
          className="[&>h2]:max-w-[25ch]"
        />
        <div className="fabrication-catalogue__tools">
          <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">Available materials and workshop tools</p>
          <ul className="flex flex-wrap gap-2">
            {tools.map((tool) => <li className="chip chip-mono" key={tool}>{tool}</li>)}
          </ul>
        </div>
      </div>

      <div className="wrap">
        {CATEGORIES.map((category, index) => (
          <article
            className={`fabrication-category ${index % 2 ? "fabrication-category--reverse" : ""}`}
            id={`fabrication-solutions-${category.index}`}
            key={category.index}
            aria-labelledby={`fabrication-solutions-title-${category.index}`}
          >
            <div className="fabrication-category__feature">
              <div className="fabrication-category__copy">
                <p className="fabrication-category__number mono">{category.index}</p>
                <h3 id={`fabrication-solutions-title-${category.index}`} className="h2">{category.title}</h3>
                <p className="text-[16px] leading-relaxed text-muted">{category.description}</p>
                <Link
                  href={category.href}
                  className="fabrication-category__cta"
                  aria-label={category.action}
                >
                  {category.action} <Arrow />
                </Link>
              </div>
              <div className="fabrication-category__visual">
                <div className="fabrication-preview frame">
                  <figure className="fabrication-preview__figure">
                    <Image
                      src={category.image.src}
                      alt={category.image.alt}
                      width={category.image.width}
                      height={category.image.height}
                      sizes="(min-width: 1024px) 48vw, 100vw"
                      className={`fabrication-preview__image ${category.image.fit === "contain" ? "fabrication-preview__image--contain" : ""}`}
                    />
                    <figcaption>
                      {"credit" in category.image ? (
                        <a href={category.image.credit} target="_blank" rel="noreferrer">
                          {category.image.caption}
                        </a>
                      ) : category.image.caption}
                    </figcaption>
                  </figure>
                  <details className="fabrication-preview__details">
                    <summary>
                      <span>View representative fabrication detail</span>
                      <span className="fabrication-preview__toggle" aria-hidden="true">+</span>
                    </summary>
                    <p>{category.example}</p>
                  </details>
                </div>
              </div>
            </div>

            <ol className="fabrication-capabilities">
              {category.capabilities.map((capability, capabilityIndex) => (
                <li className="fabrication-capability" key={capability.title}>
                  <span className="fabrication-capability__index mono">{String(capabilityIndex + 1).padStart(2, "0")}</span>
                  <details className="fabrication-capability__details">
                    <summary className="fabrication-capability__summary">
                      <span role="heading" aria-level={4} className="h3">{capability.title}</span>
                      <span className="fabrication-capability__toggle" aria-hidden="true">+</span>
                    </summary>
                    <p className="text-[14px] leading-relaxed text-muted">{capability.description}</p>
                  </details>
                </li>
              ))}
            </ol>
          </article>
        ))}
      </div>
    </section>
  );
}
