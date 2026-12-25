import Link from "next/link";
import Image from "next/image";
import { Arrow, SectionHead } from "@/components/site/ui";

const CATEGORIES = [
  {
    index: "01",
    title: "Business Software",
    description:
      "Keep stock, orders, customers, billing and employee information organised, with software shaped around how your team works.",
    visual: "erp",
    capabilities: [
      { title: "ERP Systems", description: "Integrated order management, inventory and stock control, purchasing, procurement, and production management." },
      { title: "CRM & Lead Management", description: "Customer relationship management, lead tracking, sales pipelines, and customer interaction management." },
      { title: "Billing & Commercial Operations", description: "Billing, invoicing, quotation generation, and point-of-sale systems." },
      { title: "HR & Workforce Management", description: "Employee records, attendance tracking, leave management, and payroll integration." },
      { title: "Booking & Scheduling", description: "Appointment management, resource scheduling, booking workflows, and calendar integration." },
      { title: "Spreadsheet-to-Software Migration", description: "Transform manual Excel and spreadsheet workflows into structured, automated business applications." },
    ],
  },
  {
    index: "02",
    title: "Websites & Digital Platforms",
    description:
      "Professional digital experiences and scalable web platforms that establish business presence, improve customer engagement, and support digital operations.",
    visual: "ecommerce",
    capabilities: [
      { title: "Corporate Websites", description: "Professional company websites, business websites, and landing pages." },
      { title: "E-commerce & Online Catalogues", description: "Product catalogues, online stores, product management, and shopping experiences." },
      { title: "Business Portals", description: "Custom customer portals, employee portals, and authenticated platforms." },
      { title: "Content Management", description: "CMS implementation, website redesigns, and content management solutions." },
      { title: "Integrations", description: "Payment gateway integration, authentication, login systems, and third-party service integrations." },
      { title: "SEO & Performance", description: "Technical SEO, website optimisation, loading speed improvements, and responsive performance." },
    ],
  },
  {
    index: "03",
    title: "Backend Engineering & Data Solutions",
    description:
      "Reliable backend infrastructure and intelligent data architecture that power modern applications, streamline integrations, and support business growth.",
    visual: "saas",
    capabilities: [
      { title: "API Development", description: "REST API development, webhook integrations, and system-to-system communication." },
      { title: "Security & Access Control", description: "Role-based access control, permissions management, authentication, and audit trails." },
      { title: "Database Engineering", description: "Database architecture, migration, optimisation, and performance tuning." },
      { title: "Business Intelligence", description: "Custom reports, interactive dashboards, analytics, and data pipelines." },
      { title: "SaaS Development", description: "Scalable SaaS platforms, subscription-based applications, and multi-tenant architectures." },
      { title: "Legacy Modernisation", description: "Upgrading outdated applications, restructuring existing systems, and migrating legacy infrastructure." },
    ],
  },
  {
    index: "04",
    title: "Deployment, Infrastructure & Ongoing Support",
    description:
      "From initial deployment to continuous improvement, we provide the infrastructure, monitoring, and technical support required to keep business software reliable.",
    visual: "environment",
    capabilities: [
      { title: "Infrastructure Deployment", description: "Cloud hosting, on-premise infrastructure, and application deployment." },
      { title: "Environment Management", description: "Staging environments, production environments, and release management." },
      { title: "DevOps & Automation", description: "CI/CD pipelines, automated deployment, logging, and error tracking." },
      { title: "Data Protection", description: "Backup strategies, disaster recovery planning, and tested restoration procedures." },
      { title: "Maintenance & Development", description: "Bug fixes, software maintenance, performance improvements, and feature development." },
      { title: "Training & Handover", description: "Administrator training, technical documentation, knowledge transfer, and project handover." },
    ],
  },
] as const;

const PREVIOUS_PROJECTS = [
  {
    index: "01",
    category: "Enterprise Website",
    name: "VME Precast Solutions",
    logo: "/assets/img/projects/vme-precast-logo.png",
    logoWidth: 498,
    logoHeight: 327,
    description:
      "Designed and developed a professional digital presence for VME Precast Solutions, presenting its products, capabilities, services, and industrial expertise through a structured enterprise website.",
    deliverables: [
      "Corporate website development",
      "Responsive interface design",
      "Product and service presentation",
      "Business-focused content architecture",
      "Performance and SEO optimisation",
    ],
  },
  {
    index: "02",
    category: "Enterprise Website",
    name: "Oranthai Words Worth Book House & Stationeries – Private Limited",
    logo: "/assets/img/projects/oranthai-wordsworth-logo.png",
    logoWidth: 320,
    logoHeight: 320,
    description:
      "Developed a corporate website for Oranthai Words Worth Book House & Stationeries – Private Limited, establishing a professional online presence and helping visitors understand its business offerings and services.",
    deliverables: [
      "Corporate website development",
      "Responsive UI/UX",
      "Business information architecture",
      "Service and company presentation",
      "Cross-device compatibility",
    ],
  },
] as const;

const SOFTWARE_EXAMPLES = [
  {
    title: "SaaS Platform",
    image: "/SAAS.png",
    alt: "Dark SaaS platform showcase with cloud infrastructure and analytics screens",
  },
  {
    title: "Solar Energy Monitoring",
    image: "/Enviroment.png",
    alt: "Solar energy dashboard showing system output, energy balance and battery storage",
  },
  {
    title: "E-commerce",
    image: "/ECommerece.png",
    alt: "Online shop example showing a product catalogue and headphone product detail page",
  },
  {
    title: "ERP Business Operations",
    image: "/ERP.png",
    alt: "ERP operations dashboard showing inventory, procurement, orders and warehouse information",
  },
] as const;

function SoftwareScreenshot({ example }: { example: (typeof SOFTWARE_EXAMPLES)[number] }) {
  return (
    <div className="software-example-visual">
      <Image src={example.image} alt={example.alt} fill sizes="(min-width: 1024px) 48vw, 100vw" className="software-example-visual__img" />
      <span className="software-example-visual__label">{example.title}</span>
    </div>
  );
}

function CategoryVisual({ visual }: { visual: (typeof CATEGORIES)[number]["visual"] }) {
  const example = visual === "erp"
    ? SOFTWARE_EXAMPLES[3]
    : visual === "saas"
      ? SOFTWARE_EXAMPLES[0]
      : visual === "ecommerce"
        ? SOFTWARE_EXAMPLES[2]
        : SOFTWARE_EXAMPLES[1];
  return <SoftwareScreenshot example={example} />;
}

export function SoftwareCatalogue({ tools }: { tools: readonly string[] }) {
  return (
    <>
      <section className="section software-catalogue" aria-label="Software solutions catalogue">
        <div className="wrap grid gap-12">
          <SectionHead
            eyebrow="Solutions catalogue"
            title="What We Build. How We Transform Businesses."
            lead="We engineer complete digital solutions, from business management systems and customer-facing platforms to backend infrastructure and deployment. Every solution is designed around real operational requirements."
            className="[&>h2]:max-w-[25ch]"
          />
          <div className="software-catalogue__tools">
            <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">Tools used across software services</p>
            <ul className="flex flex-wrap gap-2">
              {tools.map((tool) => <li className="chip chip-mono" key={tool}>{tool}</li>)}
            </ul>
          </div>
        </div>

        <div className="wrap">
          {CATEGORIES.map((category, index) => (
            <article
              className={`software-category ${index % 2 ? "software-category--reverse" : ""}`}
              id={`solutions-${category.index}`}
              key={category.index}
              aria-labelledby={`solutions-title-${category.index}`}
            >
              <div className="software-category__feature">
                <div className="software-category__copy">
                  <p className="software-category__number mono">{category.index}</p>
                  <h3 id={`solutions-title-${category.index}`} className="h2">{category.title}</h3>
                  <p className="text-[16px] leading-relaxed text-muted">{category.description}</p>
                  <Link href="/contact?service=software" className="software-category__cta">
                    Discuss a software project <Arrow />
                  </Link>
                </div>
                <Link
                  href="/contact?service=software"
                  aria-label={`Enquire about ${category.title}`}
                  className="software-category__visual frame ticks"
                >
                  <CategoryVisual visual={category.visual} />
                </Link>
              </div>
              <ul className="software-capabilities">
                {category.capabilities.map((capability, capabilityIndex) => (
                  <li className="software-capability" key={capability.title}>
                    <span className="software-capability__index mono">{String(capabilityIndex + 1).padStart(2, "0")}</span>
                    <div className="grid gap-2">
                      <h4 className="h3">{capability.title}</h4>
                      <p className="text-[14px] leading-relaxed text-muted">{capability.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="section software-projects" aria-label="Previous enterprise projects">
        <div className="wrap grid gap-12">
          <SectionHead
            eyebrow="Selected work"
            title="Previous Enterprise Projects"
            lead="Two corporate websites developed to establish a clear, professional presence for each organisation."
            className="[&>h2]:max-w-[25ch]"
          />
          <ol className="software-projects__list">
            {PREVIOUS_PROJECTS.map((project) => (
              <li key={project.index} className="software-project">
                <div className="software-project__identity">
                  <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">{project.index} / {project.category}</p>
                  <div className="software-project__logo frame">
                    <Image
                      src={project.logo}
                      alt={`${project.name} logo`}
                      width={project.logoWidth}
                      height={project.logoHeight}
                      sizes="(min-width: 1024px) 36vw, 100vw"
                      className="software-project__logo-image"
                    />
                  </div>
                </div>
                <div className="software-project__copy">
                  <h3 className="h2">{project.name}</h3>
                  <p className="text-[15px] leading-relaxed text-muted">{project.description}</p>
                  <ul className="software-project__deliverables" aria-label={`${project.name} deliverables`}>
                    {project.deliverables.map((deliverable) => <li key={deliverable}>{deliverable}</li>)}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

    </>
  );
}
