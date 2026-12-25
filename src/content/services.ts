// The six disciplines. Every service page, the services index, the dock's panel and the footer read from here.
// Photographs marked standIn are licensed placeholders (credits in public/assets/img/credits.json); replace them with
// the team's own photographs of the work, keeping the same path or updating `src` here. See STAND-INS.md.

export type Visual =
  | { kind: "photo"; src: string; srcSet?: string; alt: string; pos?: string; standIn: boolean }
  | { kind: "software" }
  | { kind: "automation" };

export interface Service {
  slug: string;
  index: string;
  name: string;          // short name: dock, footer, cards
  title: string;         // h1
  promise: string;       // lead under the h1
  short: string;         // one line on cards
  visual: Visual;
  thumb: string | null;  // small picture on the services index (null: the page draws its own UI)
  facts: { label: string; value: string }[];
  groups: { title: string; items: string[] }[];
  deliverables: string[];
  process: { title: string; text: string }[];
  tools: string[];
  boundary: string;
  faqs: { q: string; a: string }[];
  related: string[];
  cta: string;
  metaTitle: string;
  metaDescription: string;
}

const img = (id: string, big = true) => ({
  src: `/assets/img/photo-${id}${big ? "" : "-960"}.jpg`,
  srcSet: `/assets/img/photo-${id}-500.jpg 500w, /assets/img/photo-${id}-960.jpg 960w${big ? `, /assets/img/photo-${id}.jpg 1280w` : ""}`,
});

export const SERVICES: Service[] = [
  {
    slug: "software",
    index: "01",
    name: "Business Software",
    title: "Business software, built around how you work.",
    promise:
      "Keep stock, customer details, bookings, billing and day-to-day work organised in tools shaped around the way your business runs. We can also build websites, online stores and customer portals.",
    short: "Track stock, manage customers, send bills and bring business information together.",
    visual: { kind: "software" },
    thumb: null,
    facts: [
      { label: "Delivered as", value: "Web app, PWA or desktop tool" },
      { label: "Starts with", value: "A scoped proposal and acceptance tests" },
      { label: "You keep", value: "Source, data model and admin guide" },
    ],
    groups: [
      {
        title: "Business applications",
        items: [
          "ERP modules: orders, stock, purchasing, production",
          "CRM and lead management",
          "Billing, invoicing, quotations and point of sale",
          "HR, attendance and leave, with payroll integration",
          "Booking, scheduling and appointment systems",
          "Spreadsheet to software migration",
        ],
      },
      {
        title: "Websites and platforms",
        items: [
          "Company websites and landing pages",
          "Online catalogues and e-commerce",
          "Customer and employee portals",
          "Content management and redesigns",
          "Payment, login and third-party integrations",
          "Technical SEO and speed work",
        ],
      },
      {
        title: "Backend and data",
        items: [
          "REST APIs and webhooks",
          "Roles, permissions and audit trails",
          "Database design, migration and tuning",
          "Reports, dashboards and data pipelines",
          "SaaS and multi-tenant applications",
          "Legacy system modernisation",
        ],
      },
      {
        title: "Deployment and care",
        items: [
          "Cloud or on-premise deployment",
          "Staging and production environments",
          "CI/CD, logging and error tracking",
          "Backups with tested restores",
          "Maintenance, fixes and new features",
          "Admin training and handover",
        ],
      },
    ],
    deliverables: [
      "The running application, deployed where you choose",
      "Source code in your repository",
      "Test summary and security assessment report",
      "Architecture diagram, API documentation and data model",
      "User and administrator guides",
      "Credentials handed over securely, nothing left in our hands",
    ],
    process: [
      { title: "Scope", text: "We map the workflow, the users and their roles, then write acceptance tests with you." },
      { title: "Design", text: "Screens, data model and integrations are agreed before the first line of code." },
      { title: "Build", text: "Working increments every week or two, on a staging link you can click through." },
      { title: "Test and hand over", text: "Functional, security and restore tests, then deployment, training and the source." },
    ],
    tools: ["TypeScript", "React", "Next.js", "Python", "FastAPI", "PostgreSQL", "Supabase", "Docker"],
    boundary:
      "Custom does not always mean from scratch. When extending a platform you already use is cheaper to run, we will say so. Payroll, payments and regulated data get a separate compliance review.",
    faqs: [
      {
        q: "Do you build from scratch or customise existing software?",
        a: "Both. We scope bespoke applications, ERP and CRM modules, billing systems and internal tools, and we integrate or extend platforms you already pay for when that is the better fit.",
      },
      {
        q: "Who owns the source code?",
        a: "Ownership, licences, third-party dependencies and the source handover are written into the agreement before work starts. On a standard engagement the code is yours.",
      },
      {
        q: "Do you test for security?",
        a: "Every software project gets a security assessment sized to its scope, with findings fixed and retested. A formal penetration test or compliance audit is scoped separately.",
      },
      {
        q: "What happens after launch?",
        a: "A defect warranty is part of every delivery. Hosting, updates and new features can continue under a support agreement priced in the proposal.",
      },
    ],
    related: ["ai-automation", "electronics-iot"],
    cta: "Discuss your software",
    metaTitle: "Custom software development in Chennai",
    metaDescription:
      "Custom ERP, CRM, billing, inventory and web applications built around your workflow, tested and handed over with source code. DreamForge, Chennai.",
  },
  {
    slug: "ai-automation",
    index: "02",
    name: "AI & Smart Automation",
    title: "Let smart assistants and simple automations handle repeat work.",
    promise:
      "Get help answering customer questions, sorting enquiries, preparing quotations and sending order updates. We test each assistant or automated task with your information before it goes live.",
    short: "Handle enquiries, prepare quotations, send updates and reduce repetitive office work.",
    visual: { kind: "automation" },
    thumb: null,
    facts: [
      { label: "Delivered as", value: "Assistant, workflow or model service" },
      { label: "Tested on", value: "Your own documents and data" },
      { label: "Runs on", value: "Cloud APIs or a private model" },
    ],
    groups: [
      {
        title: "Assistants",
        items: [
          "Customer support and internal assistants",
          "Answers from your documents (RAG)",
          "Voice agents for suitable calls",
          "Handoff to a person when unsure",
        ],
      },
      {
        title: "Document and vision AI",
        items: [
          "OCR and document extraction",
          "Classification and routing",
          "Object detection and image checks",
          "Forecasting and predictive models",
        ],
      },
      {
        title: "Workflow automation",
        items: [
          "n8n workflows, built and hosted",
          "Lead capture and CRM updates",
          "WhatsApp, email and notifications",
          "Invoices, quotes and PDFs generated",
          "Scheduled reports from spreadsheets",
        ],
      },
      {
        title: "Model work",
        items: [
          "Feasibility studies before you commit",
          "Fine-tuning when data allows",
          "Private and on-device deployment",
          "Monitoring and evaluation after launch",
        ],
      },
    ],
    deliverables: [
      "The assistant, workflow or model service, deployed",
      "An evaluation report on your own sample data",
      "Documented limits and the fallback for each one",
      "Human approval steps where a decision matters",
      "Runbook for failures, retries and monitoring",
      "A running-cost estimate for models, hosting and messaging",
    ],
    process: [
      { title: "Find the task", text: "We pick one repeated task, measure how long it takes now and collect real examples." },
      { title: "Prototype", text: "A working version on your sample data, so you see the accuracy before anything else." },
      { title: "Harden", text: "Error handling, approvals, logging and a fallback path for when the model is unsure." },
      { title: "Go live", text: "Deployment, a measured before-and-after, and a review once it has run for a few weeks." },
    ],
    tools: ["OpenAI and Anthropic APIs", "Local models", "n8n", "Python", "LangChain", "OpenCV", "WhatsApp Business API"],
    boundary:
      "Model, hosting and messaging fees are separate from our work and estimated up front. Anything that decides about a person keeps a human review step.",
    faqs: [
      {
        q: "Will the AI make mistakes?",
        a: "Sometimes, which is why we test on your own examples first, show you the error rate, and build an approval or fallback step wherever a mistake would matter.",
      },
      {
        q: "Can it run without sending our data to a cloud model?",
        a: "Often, yes. Smaller private models can run on your server or a device. We compare accuracy and cost against hosted models in the feasibility stage.",
      },
      {
        q: "What is n8n and why do you use it?",
        a: "n8n is a workflow tool that connects your apps. Automations built in it are visible and editable by your team, and it can be self-hosted. We check its licence terms for your use.",
      },
    ],
    related: ["software", "robotics-drones"],
    cta: "Discuss your automation",
    metaTitle: "AI integration and n8n automation services",
    metaDescription:
      "AI assistants, document extraction, computer vision and n8n workflow automation, tested on your own data before launch. DreamForge, Chennai.",
  },
  {
    slug: "electronics-iot",
    index: "03",
    name: "Electronics & Smart Devices",
    title: "Useful smart devices for your home, farm or workplace.",
    promise:
      "Monitor water tanks, temperature, plants and machines, or control lights and appliances. We can build the device and give you a dashboard or phone alert to check what is happening.",
    short: "Control lights, water plants and check tanks, temperatures or machines remotely.",
    visual: { kind: "photo", ...img("f4071999", false), alt: "Soldering a surface-mount part onto a circuit board", pos: "50% 50%", standIn: true },
    thumb: "/assets/img/photo-f4071999-500.jpg",
    facts: [
      { label: "Delivered as", value: "Working prototype and its files" },
      { label: "Boards", value: "ESP32, STM32, Arduino, Raspberry Pi" },
      { label: "You keep", value: "Schematics, PCB files and firmware" },
    ],
    groups: [
      {
        title: "Embedded development",
        items: [
          "Circuit prototypes and custom devices",
          "Schematics and PCB layout",
          "Firmware development and debugging",
          "Sensor integration and data logging",
          "Test rigs and lab instruments",
        ],
      },
      {
        title: "IoT and monitoring",
        items: [
          "Temperature, humidity and energy monitoring",
          "Water-level and tank alerts",
          "Smart irrigation and farm sensors",
          "MQTT and HTTP device links",
          "Dashboards, alerts and device management",
        ],
      },
      {
        title: "Smart home",
        items: [
          "Lighting and appliance control",
          "Motorised curtains and occupancy rules",
          "Energy and water monitoring",
          "One dashboard for the house",
        ],
      },
    ],
    deliverables: [
      "The working device or prototype batch",
      "Schematics, PCB files and bill of materials",
      "Firmware source and flashing instructions",
      "Calibration and functional test record",
      "Dashboard or app access, handed to you",
      "Wiring and maintenance guide",
    ],
    process: [
      { title: "Define", text: "What it senses, where it lives, how it is powered and who gets the alert." },
      { title: "Breadboard", text: "A bench prototype proves the sensors, the radio and the battery life." },
      { title: "Board and enclosure", text: "A PCB and a printed enclosure, designed together so they fit first time." },
      { title: "Validate", text: "Calibration, continuity and power checks, then a field test where it will run." },
    ],
    tools: ["ESP32", "STM32", "Arduino", "Raspberry Pi", "KiCad", "MQTT", "Home Assistant"],
    boundary:
      "Mains wiring, electrical panels and safety-critical controls are installed by a licensed electrician. We state which devices a system works with rather than promising all of them.",
    faqs: [
      {
        q: "Can you make a small batch, not just one?",
        a: "Yes. After the prototype is validated we can assemble a small batch, or prepare the files for a PCB assembly house for larger runs.",
      },
      {
        q: "Will it work with my existing smart home?",
        a: "We check the devices and platforms you already have before quoting, and we name the ones the system will support.",
      },
      {
        q: "Who installs it?",
        a: "Low-voltage devices we can install and set up. Anything on mains power is installed by a qualified electrician, which we can arrange.",
      },
    ],
    related: ["cad-product-design", "software"],
    cta: "Discuss your device",
    metaTitle: "PCB, embedded systems and IoT development",
    metaDescription:
      "Circuit prototypes, PCB design, ESP32 and STM32 firmware, IoT monitoring and smart home systems, built and validated in Chennai by DreamForge.",
  },
  {
    slug: "robotics-drones",
    index: "04",
    name: "Robotics & Drones",
    title: "Robots and drones that sense, move and respond.",
    promise:
      "Explore drones that map an area, robots that avoid obstacles, and camera systems that recognise objects. We build research and industry prototypes and test behaviour in simulation before hardware trials.",
    short: "Explore mapping drones, obstacle-aware robots and custom research prototypes.",
    visual: { kind: "photo", ...img("f69306462"), alt: "A quadcopter drone in flight", pos: "50% 45%", standIn: true },
    thumb: "/assets/img/photo-f69306462-500.jpg",
    facts: [
      { label: "Delivered as", value: "Simulation, prototype or both" },
      { label: "Software", value: "ROS 2, Gazebo, PX4, ArduPilot" },
      { label: "Stage", value: "Research and prototype" },
    ],
    groups: [
      {
        title: "Robot software",
        items: [
          "ROS 2 nodes and integration",
          "SLAM, localisation and mapping",
          "Path planning and obstacle avoidance",
          "Perception with cameras and lidar",
          "Multi-robot coordination",
        ],
      },
      {
        title: "Simulation",
        items: [
          "Gazebo worlds and test scenarios",
          "URDF and SDF robot models",
          "Sensor simulation",
          "Digital twins for testing",
        ],
      },
      {
        title: "Hardware",
        items: [
          "Mobile robot and arm prototypes",
          "Drone frames and research builds",
          "Flight controller and ground station setup",
          "Telemetry and aerial data processing",
        ],
      },
    ],
    deliverables: [
      "The simulation package and its test scenarios",
      "Prototype hardware, when it is in scope",
      "ROS 2 workspace and launch files",
      "Test log stating conditions and limits",
      "CAD files for printed and cut parts",
      "Setup guide for your team or lab",
    ],
    process: [
      { title: "Model", text: "The robot, its sensors and its world are modelled from the real dimensions." },
      { title: "Simulate", text: "Behaviour is tuned in Gazebo, where a crash costs nothing." },
      { title: "Build", text: "Printed and cut parts, wiring and the controller, assembled and bench-tested." },
      { title: "Field test", text: "The same tests run on hardware, in a stated, safe environment." },
    ],
    tools: ["ROS 2", "Gazebo", "PX4", "ArduPilot", "MAVLink", "Python", "C++", "OpenCV"],
    boundary:
      "A simulation or research prototype is not proof of airworthiness or industrial readiness. Drone testing and commercial flight follow DGCA rules, and we state what was tested and where.",
    faqs: [
      {
        q: "Do you supply the hardware or only the software?",
        a: "Either. Some projects are simulation only, some add a prototype. The proposal says which, and what each one has been tested to do.",
      },
      {
        q: "Can you help our lab or research group?",
        a: "Yes. We set up ROS 2 and Gazebo environments, build research prototypes and train teams to carry the work on.",
      },
      {
        q: "Can you build a drone for commercial use?",
        a: "We build research and prototype drones. Commercial operation needs DGCA registration and certification, which sits outside a prototype build.",
      },
    ],
    related: ["electronics-iot", "ai-automation"],
    cta: "Discuss your robot",
    metaTitle: "ROS 2, Gazebo simulation and drone prototyping",
    metaDescription:
      "ROS 2 development, Gazebo simulation, mobile robot and drone prototypes, tested in simulation before hardware. DreamForge, Chennai.",
  },
  {
    slug: "cad-product-design",
    index: "05",
    name: "Product Design & 3D Modelling",
    title: "Turn a sketch, photo or idea into a buildable design.",
    promise:
      "Get custom product shapes, replacement parts, brackets and enclosures modelled from your idea. We can make a visual render, check how parts fit and prepare files for printing or manufacturing.",
    short: "Create product models, mechanical parts, enclosures and designs ready to make.",
    visual: { kind: "photo", ...img("f184784583"), alt: "Desktop 3D printers on a workbench beside a printed part", pos: "40% 50%", standIn: true },
    thumb: "/assets/img/photo-f184784583-500.jpg",
    facts: [
      { label: "Delivered as", value: "STEP, STL and drawings" },
      { label: "Software", value: "SolidWorks, Fusion, Blender" },
      { label: "Checked by", value: "A printed fit-check" },
    ],
    groups: [
      {
        title: "Mechanical design",
        items: [
          "Parts and assemblies",
          "Electronics enclosures",
          "Brackets, mounts and adapters",
          "Jigs and fixtures",
          "Reverse engineering of non-critical parts",
        ],
      },
      {
        title: "Design for making",
        items: [
          "Design for 3D printing and machining",
          "STL and STEP preparation",
          "Mesh repair and print optimisation",
          "Tolerance and fit studies",
        ],
      },
      {
        title: "Visualisation",
        items: [
          "Product renders and animations",
          "Exploded views and technical drawings",
          "Home and interior concept models",
          "Architectural scale models",
        ],
      },
    ],
    deliverables: [
      "Native CAD files and STEP exports",
      "Print-ready STL files",
      "Dimensioned drawings",
      "Fit-check print and the changes it led to",
      "Renders for your pitch or listing",
      "Bill of materials for assemblies",
    ],
    process: [
      { title: "Brief", text: "Sketches, photos or a broken part, with the sizes and the job it does." },
      { title: "Model", text: "A first CAD model you can rotate and comment on in your browser." },
      { title: "Fit-check", text: "A printed part tests the fit, then the model is corrected." },
      { title: "Release", text: "Final files, drawings and renders, ready for printing or a machine shop." },
    ],
    tools: ["SolidWorks", "Fusion", "Blender", "Onshape", "Bambu Studio", "PrusaSlicer"],
    boundary:
      "Home and interior models are concept visualisations. Approval drawings, structural or electrical design need a licensed architect or engineer.",
    faqs: [
      {
        q: "I only have a sketch. Is that enough?",
        a: "Yes. A sketch with rough sizes, a photo or the part you want to replace is enough to start. We ask questions and send a first model to react to.",
      },
      {
        q: "Can you copy a broken part?",
        a: "For non-critical parts you are entitled to reproduce, yes. We measure it, model it and print a fit-check before the final.",
      },
      {
        q: "Which file formats do I get?",
        a: "The native CAD file, STEP for any CAD program, STL for printing and PDF drawings. Renders come as images or video.",
      },
    ],
    related: ["fabrication", "electronics-iot"],
    cta: "Discuss your design",
    metaTitle: "CAD modelling, product design and rapid prototyping",
    metaDescription:
      "Mechanical CAD, enclosures, technical drawings, renders and print-ready files, checked with a printed fit test. DreamForge, Chennai.",
  },
  {
    slug: "fabrication",
    index: "06",
    name: "3D Printing & Manufacturing",
    title: "Made-to-order parts, prototypes and personalised products.",
    promise:
      "Order a custom replacement part, engineering prototype, product enclosure or personalised gift. We also make corporate items and laser-cut acrylic or wooden pieces, from a single part to a batch.",
    short: "Get custom parts, prototypes, enclosures, gifts and laser-cut products made.",
    visual: { kind: "photo", src: "/assets/img/own-lion.jpg", srcSet: "/assets/img/own-lion-700.jpg 700w, /assets/img/own-lion.jpg 881w", alt: "A faceted low-poly lion printed in the DreamForge workshop", pos: "50% 60%", standIn: false },
    thumb: "/assets/img/own-lion-700.jpg",
    facts: [
      { label: "Process", value: "FDM printing, laser cutting" },
      { label: "Quantities", value: "One part to small batches" },
      { label: "Price", value: "Instant estimate for STL files" },
    ],
    groups: [
      {
        title: "Engineering parts",
        items: [
          "Prototypes and fit-check models",
          "Enclosures, mounts and housings",
          "Jigs, fixtures and assembly aids",
          "Brackets and replacement parts",
          "Architectural and exhibition models",
        ],
      },
      {
        title: "Personal and gifts",
        items: [
          "Name tags, keychains and badges",
          "Lithophanes and photo lamps",
          "Desk organisers and stands",
          "Figures and collectibles, with design rights",
        ],
      },
      {
        title: "Bulk and corporate",
        items: [
          "Branded merchandise and awards",
          "School and college event pieces",
          "Repeat and low-volume batches",
          "Finishing and packaging",
        ],
      },
      {
        title: "Laser cutting",
        items: [
          "Acrylic and wood cutting",
          "Engraving and signage",
          "Display stands and panels",
          "Templates and model parts",
        ],
      },
    ],
    deliverables: [
      "Printed or cut parts, cleaned and checked",
      "Dimensional check against your drawing",
      "Sanding, priming or assembly when ordered",
      "Packed and shipped, or ready for pickup",
      "Print settings kept for repeat orders",
      "Design files, when we modelled them",
    ],
    process: [
      { title: "Upload or describe", text: "Send an STL for an instant estimate, or tell us what you need made." },
      { title: "Review", text: "We check the model for printability, supports and tolerances, then confirm the price." },
      { title: "Print and finish", text: "Printed, cleaned, and finished as ordered, with a dimensional check." },
      { title: "Deliver", text: "Shipped across India or collected from the workshop in Chennai." },
    ],
    tools: ["PLA", "PETG", "TPU", "Bambu Studio", "OrcaSlicer", "Acrylic", "MDF"],
    boundary:
      "Printed parts are not certified for food contact, medical use or safety-critical loads. Character figures are made only where the design licence allows it.",
    faqs: [
      {
        q: "How is the price calculated?",
        a: "Upload an STL and we measure the material and print time against our own printer settings. That gives a preliminary price, confirmed after we review the model.",
      },
      {
        q: "Can I order one part, or a hundred?",
        a: "Both. Single parts go through the quote page. For batches, send the model and quantity and we quote on capacity and finish.",
      },
      {
        q: "I don't have a 3D model.",
        a: "Describe it, send a sketch or a photo, and our CAD team will model it. Design time is quoted separately from printing.",
      },
      {
        q: "Which file types can I upload?",
        a: "STL gets an instant estimate. 3MF, OBJ and STEP are accepted and priced by hand after review.",
      },
    ],
    related: ["cad-product-design", "electronics-iot"],
    cta: "Get a print quote",
    metaTitle: "3D printing and laser cutting services in Chennai",
    metaDescription:
      "Custom 3D printing, prototypes, functional parts, gifts, bulk merchandise and laser cutting in Chennai. Upload an STL for an instant estimate.",
  },
];

/** Plain-language starting points for visitors who know the problem they need to solve. */
export const BUILD_MATCHES = [
  { need: "I want to manage my inventory.", solution: "Inventory management software", service: "software" },
  { need: "I want WhatsApp to handle customer enquiries.", solution: "WhatsApp customer assistant", service: "ai-automation" },
  { need: "I want to monitor my machines remotely.", solution: "Connected monitoring and alerts", service: "electronics-iot" },
  { need: "I want to automate my home.", solution: "Smart home controls", service: "electronics-iot" },
  { need: "I want to build an autonomous drone.", solution: "Robotics and drone development", service: "robotics-drones" },
  { need: "I have an idea for a product.", solution: "Product design and prototyping", service: "cad-product-design" },
  { need: "I need a custom-made component.", solution: "3D printing and manufacturing", service: "fabrication" },
  { need: "I want to automate repetitive office work.", solution: "AI-powered business automation", service: "ai-automation" },
] as const;

export const serviceBySlug = (slug: string) => SERVICES.find((s) => s.slug === slug);
