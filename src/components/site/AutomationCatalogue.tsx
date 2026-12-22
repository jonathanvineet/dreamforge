import Link from "next/link";
import { Arrow, SectionHead } from "@/components/site/ui";

const CATEGORIES = [
  {
    index: "01",
    title: "AI Assistants & Conversational Systems",
    description:
      "Intelligent assistants designed to interact with people, understand business context, retrieve information, and support everyday operations.",
    visual: "assistant",
    example:
      "A representative flow: an assistant retrieves relevant information from a knowledge source, cites its source, and offers a human handoff for complex requests.",
    capabilities: [
      { title: "Customer Support Assistants", description: "AI-powered assistants that respond to customer queries, provide information, and support service operations." },
      { title: "Internal Knowledge Assistants", description: "Private assistants that help employees retrieve information from internal documents, policies, manuals, and organisational knowledge bases." },
      { title: "Document-Based RAG Systems", description: "Retrieval-Augmented Generation solutions that connect language models to company documents and provide context-aware answers with source references." },
      { title: "Voice AI Agents", description: "Voice-enabled agents for suitable inbound and outbound calls, customer interactions, and structured conversations." },
      { title: "Human Handoff", description: "Escalation mechanisms that transfer conversations to human operators when the assistant lacks sufficient confidence or encounters complex requests." },
    ],
  },
  {
    index: "02",
    title: "Document Intelligence & Computer Vision",
    description:
      "AI-powered systems that extract information, interpret visual data, identify patterns, and transform unstructured inputs into actionable information.",
    visual: "documents",
    example:
      "A representative flow: documents are classified, relevant fields are extracted, and results are routed for review.",
    capabilities: [
      { title: "OCR & Document Extraction", description: "Extracting structured information from invoices, forms, scanned documents, receipts, and business records." },
      { title: "Document Classification", description: "Automatically identifying, categorising, and routing documents based on their content." },
      { title: "Object Detection", description: "Identifying and locating objects within images and video streams." },
      { title: "Visual Inspection", description: "Automated image checks for defect identification, quality inspection, and visual verification." },
      { title: "Forecasting Models", description: "Predictive models for demand estimation, trend analysis, and operational forecasting." },
      { title: "Predictive Analytics", description: "Identifying patterns and generating insights from historical and operational datasets." },
    ],
  },
  {
    index: "03",
    title: "Intelligent Workflow Automation",
    description:
      "Connected workflows that eliminate repetitive manual tasks, integrate business applications, and ensure information moves automatically between systems.",
    visual: "workflow",
    example:
      "A representative flow: a new enquiry is qualified, relevant business applications are updated, and a notification is prepared for the team.",
    capabilities: [
      { title: "n8n Workflow Development", description: "Designing, implementing, deploying, and hosting automated workflows using n8n." },
      { title: "Lead Automation", description: "Automated lead capture, qualification, CRM updates, and sales pipeline management." },
      { title: "Communication Automation", description: "WhatsApp, email, and notification integrations for automated business communication." },
      { title: "Document Generation", description: "Automated creation of invoices, quotations, reports, PDFs, and business documents." },
      { title: "Spreadsheet Automation", description: "Scheduled data processing, spreadsheet synchronisation, and automated report generation." },
      { title: "Application Integration", description: "Connecting APIs, databases, business applications, and third-party services into unified workflows." },
    ],
  },
  {
    index: "04",
    title: "Custom AI & Model Engineering",
    description:
      "Purpose-built AI solutions engineered around specific business requirements, available data, deployment constraints, and operational goals.",
    visual: "models",
    example:
      "A representative lifecycle: assess feasibility, select an appropriate deployment approach, evaluate outputs, and monitor model behaviour.",
    capabilities: [
      { title: "AI Feasibility Studies", description: "Evaluating business requirements, available datasets, technical constraints, costs, and expected outcomes before development." },
      { title: "Model Fine-Tuning", description: "Adapting existing models to specialised domains and tasks when the available training data and use case justify fine-tuning." },
      { title: "Private AI Deployment", description: "Deploying AI applications in controlled environments with appropriate data privacy and access controls." },
      { title: "On-Device AI", description: "Running suitable AI models locally on edge devices and resource-constrained hardware." },
      { title: "Model Monitoring", description: "Monitoring model performance, reliability, latency, and operational behaviour after deployment." },
      { title: "Evaluation & Improvement", description: "Testing model quality, tracking accuracy, evaluating outputs, and continuously improving deployed systems." },
    ],
  },
] as const;

function AssistantVisual() {
  return (
    <div className="ai-assistant" role="img" aria-label="An anonymised sample AI conversation showing a cited knowledge source and human handoff">
      <div className="ai-visual__header">
        <span className="mono">KNOWLEDGE ASSISTANT / SAMPLE</span>
        <span className="ai-visual__status">SOURCE-BASED</span>
      </div>
      <div className="ai-assistant__thread">
        <div className="ai-assistant__message ai-assistant__message--user">Where can I find the relevant policy?</div>
        <div className="ai-assistant__message ai-assistant__message--answer">
          <span className="mono">ASSISTANT RESPONSE / SAMPLE</span>
          <p>Search the knowledge base for a clear, sourced answer.</p>
          <span className="ai-assistant__source">Source reference · Sample handbook</span>
        </div>
        <span className="ai-assistant__handoff">Escalate to a person when needed</span>
      </div>
    </div>
  );
}

function DocumentVisual() {
  return (
    <div className="ai-document" role="img" aria-label="A representative document intake and information extraction interface">
      <div className="ai-visual__header">
        <span className="mono">DOCUMENT INTAKE / SAMPLE</span>
        <span className="ai-visual__status">REVIEW AVAILABLE</span>
      </div>
      <div className="ai-document__workspace">
        <div className="ai-document__page">
          <span className="mono">SAMPLE DOCUMENT</span>
          <span className="ai-document__line ai-document__line--wide" />
          <span className="ai-document__line" />
          <span className="ai-document__line ai-document__line--short" />
          <span className="ai-document__highlight" />
          <span className="ai-document__line ai-document__line--wide" />
          <span className="ai-document__line" />
        </div>
        <div className="ai-document__fields">
          <span className="mono">EXTRACTED FIELDS</span>
          <div><span>Document type</span><strong>Invoice</strong></div>
          <div><span>Key information</span><strong>Fields identified</strong></div>
          <div><span>Next step</span><strong>Review and route</strong></div>
        </div>
      </div>
      <div className="ai-document__steps">
        <span>Classify</span><Arrow /><span>Extract</span><Arrow /><span>Review</span>
      </div>
    </div>
  );
}

function WorkflowVisual() {
  return (
    <div className="ai-workflow" role="img" aria-label="A sample connected workflow from a new enquiry through qualification and application updates to a team notification">
      <div className="ai-visual__header">
        <span className="mono">CONNECTED WORKFLOW / SAMPLE</span>
        <span className="ai-visual__status">REPRESENTATIVE FLOW</span>
      </div>
      <div className="ai-workflow__nodes">
        <div className="ai-workflow__node"><span className="mono">01 / TRIGGER</span><strong>New enquiry</strong></div>
        <Arrow className="ai-workflow__arrow" />
        <div className="ai-workflow__node ai-workflow__node--active"><span className="mono">02 / PROCESS</span><strong>Qualify details</strong></div>
        <Arrow className="ai-workflow__arrow" />
        <div className="ai-workflow__node"><span className="mono">03 / ACTION</span><strong>Update system</strong></div>
        <Arrow className="ai-workflow__arrow" />
        <div className="ai-workflow__node"><span className="mono">04 / OUTPUT</span><strong>Notify team</strong></div>
      </div>
      <div className="ai-workflow__footer mono">APPLICATIONS · DATA · HUMAN REVIEW</div>
    </div>
  );
}

function ModelVisual() {
  return (
    <div className="ai-model" role="img" aria-label="A representative AI model lifecycle from feasibility through deployment and monitoring">
      <div className="ai-visual__header">
        <span className="mono">MODEL ENGINEERING / SAMPLE</span>
        <span className="ai-visual__status">EVALUATION LOOP</span>
      </div>
      <div className="ai-model__stages">
        <div className="ai-model__stage"><span className="mono">01</span><strong>Feasibility</strong><small>Data · constraints · cost</small></div>
        <div className="ai-model__stage"><span className="mono">02</span><strong>Model choice</strong><small>Cloud · private · edge</small></div>
        <div className="ai-model__stage ai-model__stage--active"><span className="mono">03</span><strong>Evaluate</strong><small>Quality · reliability</small></div>
        <div className="ai-model__stage"><span className="mono">04</span><strong>Monitor</strong><small>Latency · behaviour</small></div>
      </div>
      <div className="ai-model__loop"><span />Continuous review and improvement</div>
    </div>
  );
}

function CategoryVisual({ visual }: { visual: (typeof CATEGORIES)[number]["visual"] }) {
  if (visual === "assistant") return <AssistantVisual />;
  if (visual === "documents") return <DocumentVisual />;
  if (visual === "workflow") return <WorkflowVisual />;
  return <ModelVisual />;
}

export function AutomationCatalogue({ tools }: { tools: readonly string[] }) {
  return (
    <section className="section ai-catalogue" aria-label="AI and intelligent automation solutions">
      <div className="wrap grid gap-12">
        <SectionHead
          eyebrow="AI & Intelligent Automation"
          title="Intelligence That Works Beyond Automation."
          lead="We build intelligent systems that understand information, automate repetitive operations, and help businesses make better decisions. From AI-powered assistants to end-to-end workflow automation, we turn emerging technologies into practical business solutions."
          className="[&>h2]:max-w-[25ch]"
        />
        <div className="ai-catalogue__tools">
          <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">Tools used across AI and automation</p>
          <ul className="flex flex-wrap gap-2">
            {tools.map((tool) => <li className="chip chip-mono" key={tool}>{tool}</li>)}
          </ul>
        </div>
      </div>

      <div className="wrap">
        {CATEGORIES.map((category, index) => (
          <article
            className={`ai-category ${index % 2 ? "ai-category--reverse" : ""}`}
            id={`ai-solutions-${category.index}`}
            key={category.index}
            aria-labelledby={`ai-solutions-title-${category.index}`}
          >
            <div className="ai-category__feature">
              <div className="ai-category__copy">
                <p className="ai-category__number mono">{category.index}</p>
                <h3 id={`ai-solutions-title-${category.index}`} className="h2">{category.title}</h3>
                <p className="text-[16px] leading-relaxed text-muted">{category.description}</p>
                <Link
                  href="/contact?service=ai-automation"
                  className="ai-category__cta"
                  aria-label={`Discuss ${category.title}`}
                >
                  Discuss this solution <Arrow />
                </Link>
              </div>
              <div className="ai-category__visual">
                <div className="ai-preview frame">
                  <figure className="ai-preview__figure">
                    <CategoryVisual visual={category.visual} />
                  </figure>
                  <details className="ai-preview__details">
                    <summary>
                      <span>View representative workflow</span>
                      <span className="ai-preview__toggle" aria-hidden="true">+</span>
                    </summary>
                    <p>{category.example}</p>
                  </details>
                </div>
              </div>
            </div>

            <ol className="ai-capabilities">
              {category.capabilities.map((capability, capabilityIndex) => (
                <li className="ai-capability" key={capability.title}>
                  <span className="ai-capability__index mono">{String(capabilityIndex + 1).padStart(2, "0")}</span>
                  <details className="ai-capability__details">
                    <summary className="ai-capability__summary">
                      <span role="heading" aria-level={4} className="h3">{capability.title}</span>
                      <span className="ai-capability__toggle" aria-hidden="true">+</span>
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
