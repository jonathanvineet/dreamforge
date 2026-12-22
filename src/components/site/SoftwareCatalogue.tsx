import Link from "next/link";
import Image from "next/image";
import { Arrow, SectionHead } from "@/components/site/ui";
import { SoftwareUI } from "@/components/site/visuals";

const CATEGORIES = [
  {
    index: "01",
    title: "Enterprise Software & Business Management Systems",
    description:
      "Custom-built enterprise software designed to digitise business operations, centralise information, and improve efficiency across departments.",
    visual: "enterprise",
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
    visual: "websites",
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
    visual: "backend",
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
    visual: "deployment",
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

function WebsitePreview() {
  return (
    <div className="solution-website" role="img" aria-label="An anonymised representative business website and product catalogue interface">
      <div className="solution-browser-bar">
        <span className="solution-browser-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="mono">REPRESENTATIVE WEBSITE / ANONYMISED</span>
      </div>
      <div className="solution-website__body">
        <div className="solution-website__nav">
          <span className="mono">BUSINESS PLATFORM</span>
          <span className="solution-website__links"><span>About</span><span>Services</span><span>Catalogue</span></span>
        </div>
        <div className="solution-website__hero">
          <div className="grid gap-4">
            <p className="mono text-[10px] uppercase tracking-[0.08em] text-faint">Digital presence / product showcase</p>
            <p className="h3 max-w-[18ch]">A clear place for products and services.</p>
            <span className="solution-website__button">Explore the catalogue <Arrow /></span>
          </div>
          <div className="solution-website__tiles" aria-hidden="true"><span /><span /><span /></div>
        </div>
        <div className="solution-website__footer mono">PRODUCT CATEGORIES <span>01 / 02 / 03</span></div>
      </div>
    </div>
  );
}

function BackendPreview() {
  return (
    <div className="solution-architecture" role="img" aria-label="Representative system architecture linking applications, REST APIs, a database, and reporting">
      <div className="solution-architecture__node"><span className="mono">01 / CLIENT</span><strong>Applications</strong><small>Web · portal · SaaS</small></div>
      <Arrow className="solution-architecture__arrow" />
      <div className="solution-architecture__node solution-architecture__node--api"><span className="mono">02 / SERVICE</span><strong>REST APIs</strong><small>Access · integrations</small></div>
      <Arrow className="solution-architecture__arrow" />
      <div className="solution-architecture__stack">
        <div className="solution-architecture__node"><span className="mono">03 / DATA</span><strong>Database</strong><small>Model · migration</small></div>
        <div className="solution-architecture__node"><span className="mono">04 / INSIGHT</span><strong>Reports</strong><small>Analytics · pipelines</small></div>
      </div>
    </div>
  );
}

function DeploymentPreview() {
  return (
    <div className="solution-deployment" role="img" aria-label="Representative release workflow from staging through CI/CD to production, monitoring, and backup">
      <div className="solution-deployment__stages">
        <div className="solution-deployment__stage"><span className="mono">01</span><strong>Staging</strong><small>Test and review</small></div>
        <Arrow className="solution-deployment__arrow" />
        <div className="solution-deployment__stage solution-deployment__stage--release"><span className="mono">02</span><strong>CI/CD release</strong><small>Build and deploy</small></div>
        <Arrow className="solution-deployment__arrow" />
        <div className="solution-deployment__stage"><span className="mono">03</span><strong>Production</strong><small>Monitor and support</small></div>
      </div>
      <div className="solution-deployment__care">
        <span>Logging & error tracking</span>
        <span>Backup & restore</span>
        <span>Maintenance & handover</span>
      </div>
    </div>
  );
}

function CategoryVisual({ visual }: { visual: (typeof CATEGORIES)[number]["visual"] }) {
  if (visual === "enterprise") return <SoftwareUI />;
  if (visual === "websites") return <WebsitePreview />;
  if (visual === "backend") return <BackendPreview />;
  return <DeploymentPreview />;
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
