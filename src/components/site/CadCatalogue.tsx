import Image from "next/image";
import Link from "next/link";
import { Arrow, SectionHead } from "@/components/site/ui";

const CATEGORIES = [
  {
    index: "01",
    title: "Mechanical CAD & Assemblies",
    description:
      "Parts, assemblies, enclosures, brackets and fixtures modelled around how they fit and the process that will make them.",
    visual: "mechanical",
    example:
      "Illustrative CAD model view showing a generic enclosure form with mounting features and dimension callouts.",
    capabilities: [
      { title: "Parts & Assemblies", description: "Model individual components and assemblies from sketches, photos, measurements or an existing part." },
      { title: "Electronics Enclosures", description: "Design enclosures for electronic products and their component layouts." },
      { title: "Brackets, Mounts & Adapters", description: "Create mechanical interfaces for mounting, positioning and connecting parts." },
      { title: "Jigs & Fixtures", description: "Design task-specific aids for holding, positioning or checking components." },
      { title: "Reverse Engineering", description: "Recreate non-critical parts you are entitled to reproduce from measurements and reference geometry." },
    ],
  },
  {
    index: "02",
    title: "Design for Making & Fit-Checks",
    description:
      "Prepare designs for 3D printing or machining, then use a printed fit-check to catch changes before final files are released.",
    visual: "fit-check",
    example:
      "Representative stock photo of desktop 3D printers beside a printed part. It illustrates the prototyping process and is not a completed client project.",
    capabilities: [
      { title: "Design for 3D Printing & Machining", description: "Shape parts around the selected fabrication process and its practical constraints." },
      { title: "STL & STEP Preparation", description: "Prepare mesh and exchange files for printing or use in other CAD programs." },
      { title: "Mesh Repair & Print Optimisation", description: "Repair meshes and prepare models for print workflows." },
      { title: "Tolerance & Fit Studies", description: "Check clearances and mating parts so assemblies fit as intended." },
      { title: "Printed Fit-Checks", description: "Print a test part, review the fit, and update the model before final handover." },
    ],
  },
  {
    index: "03",
    title: "Visualisation & Technical Drawings",
    description:
      "Communicate a design with product renders, animations, exploded views and drawings prepared for review or handover.",
    visual: "drawing",
    example:
      "Illustrative drawing sheet showing generic orthographic views and dimension callouts, not a released production drawing.",
    capabilities: [
      { title: "Product Renders & Animations", description: "Create still renders and animations to help present a product concept." },
      { title: "Exploded Views", description: "Show how assembly components relate to one another in a clear visual breakdown." },
      { title: "Technical Drawings", description: "Prepare dimensioned drawings for design review and fabrication handover." },
      { title: "Home & Interior Concept Models", description: "Build concept models for home and interior visualisation." },
      { title: "Architectural Scale Models", description: "Model architectural concepts as scale-model geometry." },
    ],
  },
] as const;

function MechanicalVisual() {
  return (
    <div className="cad-visual" role="img" aria-label="Illustrative isometric CAD enclosure with mounting holes and dimension callouts">
      <div className="cad-visual__header">
        <span className="mono">MECHANICAL CAD / ISOMETRIC VIEW</span>
        <span className="cad-visual__tag">ILLUSTRATIVE MODEL</span>
      </div>
      <div className="cad-visual__viewport">
        <svg viewBox="0 0 640 300" aria-hidden="true">
          <g className="cad-model__part">
            <path d="M184 91 352 54l111 62-171 43z" />
            <path d="m292 159 171-43v91l-171 42z" />
            <path d="m184 91 108 68v90l-108-68z" />
            <path className="cad-model__edge" d="m214 97 158-35m-87 108 136-35m-99 45 136-36" />
            <ellipse cx="225" cy="111" rx="8" ry="5" />
            <ellipse cx="347" cy="77" rx="8" ry="5" />
            <ellipse cx="281" cy="148" rx="8" ry="5" />
          </g>
          <g className="cad-model__dimensions">
            <path d="M184 65V42m279 10v-22M184 33h279m-17-7 17 7-17 7" />
            <path d="M478 116h22m-22 91h22m15-91v91m-7-17 7 17 7-17" />
            <text x="315" y="24">L</text>
            <text x="521" y="165">H</text>
          </g>
          <g className="cad-model__labels">
            <text x="70" y="256">ENCLOSURE</text>
            <text x="70" y="274">MOUNTING FEATURES</text>
          </g>
        </svg>
        <span className="cad-visual__axis mono">X / Y / Z · MODEL VIEW</span>
      </div>
    </div>
  );
}

function FitCheckVisual() {
  return (
    <div className="cad-fit-check">
      <div className="cad-visual__header">
        <span className="mono">PROTOTYPING / FIT-CHECK</span>
        <span className="cad-visual__tag">STOCK REFERENCE</span>
      </div>
      <figure className="cad-fit-check__figure">
        <Image
          src="/assets/img/photo-f184784583-960.jpg"
          alt="Desktop 3D printers on a workbench beside a printed part"
          width={960}
          height={640}
          sizes="(min-width: 1024px) 48vw, 100vw"
          className="cad-fit-check__image"
        />
        <figcaption>Stock reference photo · not a completed project</figcaption>
      </figure>
      <div className="cad-fit-check__footer mono">MODEL · PRINT · CHECK · REFINE</div>
    </div>
  );
}

function DrawingVisual() {
  return (
    <div className="cad-visual" role="img" aria-label="Illustrative technical drawing sheet with front, side and isometric component views">
      <div className="cad-visual__header">
        <span className="mono">TECHNICAL DRAWING / VIEW SHEET</span>
        <span className="cad-visual__tag">ILLUSTRATIVE</span>
      </div>
      <div className="cad-drawing__viewport">
        <svg viewBox="0 0 640 300" aria-hidden="true">
          <g className="cad-drawing__geometry">
            <rect x="64" y="70" width="188" height="118" rx="16" />
            <circle cx="94" cy="100" r="8" />
            <circle cx="222" cy="100" r="8" />
            <circle cx="94" cy="158" r="8" />
            <circle cx="222" cy="158" r="8" />
            <path d="M83 218h151m-121-20v40m90-40v40" />
            <path d="M336 92h174v88H336zm174 0 55 27v88l-55-27" />
            <path d="M336 180h174m-174 27 174 0" />
            <path className="cad-drawing__center" d="M52 129h212M158 58v142M324 136h192" />
          </g>
          <g className="cad-drawing__dimensions">
            <path d="M64 49v-17m188 17v-17M64 39h188m-14-6 14 6-14 6" />
            <path d="M45 70H28m17 118H28M36 70v118m-6-14 6 14 6-14" />
            <text x="151" y="27">L</text>
            <text x="13" y="135">H</text>
            <text x="380" y="244">ORTHOGRAPHIC VIEWS</text>
          </g>
        </svg>
        <span className="cad-drawing__note mono">DIMENSION LABELS SHOWN · NO PROJECT MEASUREMENTS</span>
      </div>
    </div>
  );
}

function CategoryVisual({ visual }: { visual: (typeof CATEGORIES)[number]["visual"] }) {
  if (visual === "mechanical") return <MechanicalVisual />;
  if (visual === "fit-check") return <FitCheckVisual />;
  return <DrawingVisual />;
}

export function CadCatalogue({ tools }: { tools: readonly string[] }) {
  return (
    <section className="section cad-catalogue" aria-label="Product Design and 3D Modelling solutions">
      <div className="wrap grid gap-12">
        <SectionHead
          eyebrow="Product Design & 3D Modelling"
          title="Design It Right Before It Is Built."
          lead="Parts, assemblies, enclosures and drawings modelled to fit. We design for the process that will make them, then print a fit-check and refine the model."
          className="[&>h2]:max-w-[25ch]"
        />
        <div className="cad-catalogue__tools">
          <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">Design and fabrication tools</p>
          <ul className="flex flex-wrap gap-2">
            {tools.map((tool) => <li className="chip chip-mono" key={tool}>{tool}</li>)}
          </ul>
        </div>
      </div>

      <div className="wrap">
        {CATEGORIES.map((category, index) => (
          <article
            className={`cad-category ${index % 2 ? "cad-category--reverse" : ""}`}
            id={`cad-solutions-${category.index}`}
            key={category.index}
            aria-labelledby={`cad-solutions-title-${category.index}`}
          >
            <div className="cad-category__feature">
              <div className="cad-category__copy">
                <p className="cad-category__number mono">{category.index}</p>
                <h3 id={`cad-solutions-title-${category.index}`} className="h2">{category.title}</h3>
                <p className="text-[16px] leading-relaxed text-muted">{category.description}</p>
                <Link
                  href="/contact?service=cad-product-design"
                  className="cad-category__cta"
                  aria-label={`Discuss ${category.title}`}
                >
                  Discuss this design <Arrow />
                </Link>
              </div>
              <div className="cad-category__visual">
                <div className="cad-preview frame">
                  <figure className="cad-preview__figure">
                    <CategoryVisual visual={category.visual} />
                  </figure>
                  <details className="cad-preview__details">
                    <summary>
                      <span>View representative design detail</span>
                      <span className="cad-preview__toggle" aria-hidden="true">+</span>
                    </summary>
                    <p>{category.example}</p>
                  </details>
                </div>
              </div>
            </div>

            <ol className="cad-capabilities">
              {category.capabilities.map((capability, capabilityIndex) => (
                <li className="cad-capability" key={capability.title}>
                  <span className="cad-capability__index mono">{String(capabilityIndex + 1).padStart(2, "0")}</span>
                  <details className="cad-capability__details">
                    <summary className="cad-capability__summary">
                      <span role="heading" aria-level={4} className="h3">{capability.title}</span>
                      <span className="cad-capability__toggle" aria-hidden="true">+</span>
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
