import Image from "next/image";
import Link from "next/link";
import { Arrow, SectionHead } from "@/components/site/ui";

const CATEGORIES = [
  {
    index: "01",
    title: "Embedded Systems & Electronics Development",
    description:
      "Custom electronic systems engineered from concept to prototype, combining hardware design, embedded programming, sensor integration, and real-world testing.",
    visual: "embedded",
    example:
      "Representative hardware reference: a surface-mount component being soldered onto a circuit board. The photo is illustrative and does not depict a completed project.",
    capabilities: [
      { title: "Circuit Prototyping", description: "Electronic circuit development, component selection, breadboard prototyping, and custom hardware development." },
      { title: "Schematic & PCB Design", description: "Electronic schematics, PCB layout, component placement, routing, and board design for custom applications." },
      { title: "Firmware Development", description: "Embedded C/C++ programming, microcontroller configuration, peripheral interfacing, and firmware debugging." },
      { title: "Sensor Integration", description: "Integration of temperature, pressure, motion, proximity, environmental, and industrial sensors." },
      { title: "Data Acquisition & Logging", description: "Real-time sensor data collection, processing, storage, and monitoring." },
      { title: "Test Rigs & Laboratory Instruments", description: "Custom testing equipment, measurement systems, electronic test fixtures, and laboratory automation solutions." },
    ],
  },
  {
    index: "02",
    title: "IoT & Intelligent Monitoring Systems",
    description:
      "Connected monitoring solutions that collect real-time information from physical environments, provide remote visibility, and enable timely automated responses.",
    visual: "iot",
    example:
      "Representative dashboard view showing reservoir level, site location, and environmental readings. User-supplied reference imagery; no live device connection is implied.",
    capabilities: [
      { title: "Environmental Monitoring", description: "Temperature, humidity, and environmental parameter monitoring with real-time data collection." },
      { title: "Water-Level Monitoring", description: "Tank-level sensing, water-level tracking, overflow prevention, and automated alerts." },
      { title: "Energy Monitoring", description: "Electricity consumption tracking, energy usage analytics, and monitoring dashboards." },
      { title: "Smart Agriculture", description: "Intelligent irrigation systems, soil and environmental sensors, and agricultural monitoring solutions." },
      { title: "IoT Connectivity", description: "MQTT and HTTP communication protocols, device-to-server communication, and connected sensor networks." },
      { title: "Monitoring Dashboards", description: "Real-time visualisation, historical data tracking, threshold-based alerts, and device management." },
    ],
  },
  {
    index: "03",
    title: "Smart Home & Building Automation",
    description:
      "Intelligent automation systems that connect household devices, simplify everyday operations, and provide centralised control over residential environments.",
    visual: "smart-home",
    example:
      "Representative smart-home dashboard with room navigation, device controls, CCTV, and energy usage. User-supplied reference imagery; no live device connection is implied.",
    capabilities: [
      { title: "Lighting Automation", description: "Smart lighting control, scheduling, remote switching, and automated lighting scenes." },
      { title: "Appliance Control", description: "Connected appliance management, remote operation, and intelligent control systems." },
      { title: "Motorised Curtains", description: "Automated curtain and blind control using scheduling, environmental conditions, and user-defined triggers." },
      { title: "Occupancy-Based Automation", description: "Motion detection, occupancy sensing, and automated control based on room activity." },
      { title: "Energy & Water Monitoring", description: "Household electricity and water consumption monitoring with usage insights." },
      { title: "Centralised Home Dashboard", description: "A unified interface to monitor and control connected home devices, automation routines, and household systems." },
    ],
  },
] as const;

function EmbeddedHardwareVisual() {
  return (
    <div className="embedded-hardware" role="img" aria-label="Representative stock photograph of a surface-mount component being soldered onto a circuit board">
      <div className="embedded-visual__header">
        <span className="mono">ELECTRONICS ENGINEERING / REFERENCE</span>
        <span className="embedded-visual__tag">REPRESENTATIVE PHOTO</span>
      </div>
      <figure className="embedded-hardware__figure">
        <Image
          src="/assets/img/photo-f4071999-960.jpg"
          alt="Representative stock photo of a component being soldered onto a circuit board"
          width={960}
          height={640}
          sizes="(min-width: 1024px) 48vw, 100vw"
          className="embedded-hardware__image"
        />
        <figcaption>Stock reference image · not a completed project</figcaption>
      </figure>
      <div className="embedded-hardware__footer mono">CIRCUITS · FIRMWARE · TESTING</div>
    </div>
  );
}

function IotArchitectureVisual() {
  return (
    <div className="iot-architecture" role="group" aria-label="IoT monitoring dashboard visual reference">
      <div className="embedded-visual__header">
        <span className="mono">IOT MONITORING / DASHBOARD</span>
        <span className="embedded-visual__tag">VISUAL REFERENCE</span>
      </div>
      <figure className="iot-dashboard">
        <Image
          src="/assets/img/embedded/iot-reservoir-dashboard.webp"
          alt="IoT reservoir dashboard showing tank level, site location, temperature, humidity, and water-level readings"
          width={1231}
          height={753}
          sizes="(min-width: 1024px) 48vw, 100vw"
          className="embedded-dashboard__image"
        />
        <figcaption>Reservoir and environmental monitoring · visual reference only</figcaption>
      </figure>
    </div>
  );
}

function SmartHomeVisual() {
  return (
    <div className="smart-home" role="group" aria-label="Smart-home dashboard visual reference">
      <div className="embedded-visual__header">
        <span className="mono">SMART HOME / DASHBOARD</span>
        <span className="embedded-visual__tag">VISUAL REFERENCE</span>
      </div>
      <figure className="smart-home__screenshot">
        <Image
          src="/assets/img/embedded/smart-home-dashboard.webp"
          alt="Smart-home dashboard showing room selection, security, Wi-Fi, lighting, appliances, and energy usage"
          width={921}
          height={725}
          sizes="(min-width: 1024px) 48vw, 100vw"
          className="embedded-dashboard__image"
        />
        <figcaption>Room and device controls · visual reference only</figcaption>
      </figure>
    </div>
  );
}

function CategoryVisual({ visual }: { visual: (typeof CATEGORIES)[number]["visual"] }) {
  if (visual === "embedded") return <EmbeddedHardwareVisual />;
  if (visual === "iot") return <IotArchitectureVisual />;
  return <SmartHomeVisual />;
}

export function EmbeddedCatalogue({ tools }: { tools: readonly string[] }) {
  return (
    <section className="section embedded-catalogue" aria-label="Embedded systems and IoT solutions">
      <div className="wrap grid gap-12">
        <SectionHead
          eyebrow="Embedded Systems & Connected Technologies"
          title="Engineering Intelligence Into the Physical World."
          lead="From custom electronic hardware and embedded firmware to connected monitoring systems and intelligent home automation, we engineer solutions that bridge the physical and digital worlds."
          className="[&>h2]:max-w-[25ch]"
        />
        <div className="embedded-catalogue__tools">
          <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">Tools used across embedded and IoT engineering</p>
          <ul className="flex flex-wrap gap-2">
            {tools.map((tool) => <li className="chip chip-mono" key={tool}>{tool}</li>)}
          </ul>
        </div>
      </div>

      <div className="wrap">
        {CATEGORIES.map((category, index) => (
          <article
            className={`embedded-category ${index % 2 ? "embedded-category--reverse" : ""}`}
            id={`embedded-solutions-${category.index}`}
            key={category.index}
            aria-labelledby={`embedded-solutions-title-${category.index}`}
          >
            <div className="embedded-category__feature">
              <div className="embedded-category__copy">
                <p className="embedded-category__number mono">{category.index}</p>
                <h3 id={`embedded-solutions-title-${category.index}`} className="h2">{category.title}</h3>
                <p className="text-[16px] leading-relaxed text-muted">{category.description}</p>
                <Link
                  href="/contact?service=electronics-iot"
                  className="embedded-category__cta"
                  aria-label={`Discuss ${category.title}`}
                >
                  Discuss this solution <Arrow />
                </Link>
              </div>
              <div className="embedded-category__visual">
                <div className={`embedded-preview frame ${category.visual === "iot" ? "embedded-preview--iot" : category.visual === "smart-home" ? "embedded-preview--smart-home" : ""}`}>
                  <figure className="embedded-preview__figure">
                    <CategoryVisual visual={category.visual} />
                  </figure>
                  <details className="embedded-preview__details">
                    <summary>
                      <span>View representative system detail</span>
                      <span className="embedded-preview__toggle" aria-hidden="true">+</span>
                    </summary>
                    <p>{category.example}</p>
                  </details>
                </div>
              </div>
            </div>

            <ol className="embedded-capabilities">
              {category.capabilities.map((capability, capabilityIndex) => (
                <li className="embedded-capability" key={capability.title}>
                  <span className="embedded-capability__index mono">{String(capabilityIndex + 1).padStart(2, "0")}</span>
                  <details className="embedded-capability__details">
                    <summary className="embedded-capability__summary">
                      <span role="heading" aria-level={4} className="h3">{capability.title}</span>
                      <span className="embedded-capability__toggle" aria-hidden="true">+</span>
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
