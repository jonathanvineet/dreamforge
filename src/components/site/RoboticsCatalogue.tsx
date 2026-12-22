import Image from "next/image";
import Link from "next/link";
import { Arrow, SectionHead } from "@/components/site/ui";

const CATEGORIES = [
  {
    index: "01",
    title: "Robotics Software & Autonomous Navigation",
    description:
      "Intelligent robotics software that enables machines to perceive their surroundings, understand their position, plan movements, and execute autonomous operations.",
    visual: "navigation",
    example:
      "Representative system view: sensor and perception data feed mapping and navigation components, with planned motion passed to a robot controller.",
    capabilities: [
      { title: "ROS 2 Development", description: "Development of ROS 2 nodes, packages, communication interfaces, system integration, and distributed robotic software architectures." },
      { title: "SLAM & Mapping", description: "Simultaneous Localisation and Mapping, environmental mapping, map generation, and navigation environment reconstruction." },
      { title: "Localisation & Navigation", description: "Robot localisation, pose estimation, coordinate transformations, and autonomous navigation systems." },
      { title: "Path Planning", description: "Development and integration of navigation algorithms, trajectory planning, route optimisation, and obstacle avoidance." },
      { title: "Robotic Perception", description: "Camera-based perception, LiDAR processing, sensor fusion, object detection, and environmental understanding." },
      { title: "Multi-Robot Coordination", description: "Communication and coordination between multiple robotic platforms, collaborative navigation, and distributed robotic operations." },
    ],
  },
  {
    index: "02",
    title: "Robotics Simulation & Digital Twins",
    description:
      "Virtual robotics environments that enable system development, algorithm validation, sensor testing, and autonomous behaviour evaluation before real-world deployment.",
    visual: "simulation",
    example:
      "Representative simulation view: a virtual robot model follows a planned route through a mapped environment while simulated sensors provide test data.",
    capabilities: [
      { title: "Gazebo Simulation", description: "Development of Gazebo environments, custom simulation worlds, testing scenarios, and robotic environments." },
      { title: "Robot Modelling", description: "Creation and configuration of URDF and SDF robot models, including articulated structures and mechanical configurations." },
      { title: "Sensor Simulation", description: "Simulation and integration of cameras, LiDAR, IMU, GPS, depth sensors, and other robotic sensors." },
      { title: "Digital Twins", description: "Development of virtual representations of robotic systems and environments for testing, visualisation, and system validation." },
      { title: "Autonomous Testing", description: "Testing navigation, obstacle avoidance, perception, and robotic behaviour within controlled simulation environments." },
      { title: "Simulation-to-Real Integration", description: "Preparing and validating simulation configurations for eventual deployment on physical robotic hardware." },
    ],
  },
  {
    index: "03",
    title: "Robotics Hardware & Aerial Systems",
    description:
      "Custom robotic and unmanned aerial platforms developed through hardware integration, mechanical prototyping, embedded systems, and autonomous control technologies.",
    visual: "hardware",
    example:
      "Representative hardware reference only. The photograph is illustrative and does not depict a completed DreamForge or client deployment.",
    capabilities: [
      { title: "Mobile Robot Prototyping", description: "Development of mobile robotic platforms, mechanical assemblies, drivetrain integration, and sensor mounting." },
      { title: "Robotic Arm Prototypes", description: "Robotic manipulator prototypes, actuator integration, joint control, and hardware interfacing." },
      { title: "Drone Development", description: "UAV frame design, component integration, research platforms, and custom drone prototyping." },
      { title: "Flight Controller Integration", description: "Flight controller configuration, autopilot setup, sensor calibration, and ground station integration." },
      { title: "Telemetry Systems", description: "Wireless telemetry, communication links, real-time flight data, and remote monitoring." },
      { title: "Aerial Data Processing", description: "Processing and visualisation of aerial sensor data, flight logs, imagery, and other collected datasets." },
    ],
  },
] as const;

function NavigationVisual() {
  return (
    <div className="robotics-navigation" role="img" aria-label="Representative ROS 2 communication flow above a sample SLAM map and navigation path">
      <div className="robotics-visual__header">
        <span className="mono">ROS 2 / NAVIGATION SYSTEM</span>
        <span className="robotics-visual__tag">REPRESENTATIVE VIEW</span>
      </div>
      <div className="robotics-navigation__pipeline">
        <div className="robotics-navigation__node"><span className="mono">INPUT</span><strong>Camera · LiDAR</strong></div>
        <Arrow className="robotics-navigation__arrow" />
        <div className="robotics-navigation__node robotics-navigation__node--active"><span className="mono">PERCEPTION</span><strong>Map · pose</strong></div>
        <Arrow className="robotics-navigation__arrow" />
        <div className="robotics-navigation__node"><span className="mono">PLANNING</span><strong>Path · avoid</strong></div>
        <Arrow className="robotics-navigation__arrow" />
        <div className="robotics-navigation__node"><span className="mono">CONTROL</span><strong>Robot motion</strong></div>
      </div>
      <div className="robotics-navigation__map">
        <span className="mono">SLAM MAP / SAMPLE</span>
        <svg viewBox="0 0 640 170" preserveAspectRatio="none" aria-hidden="true">
          <path className="robotics-map__walls" d="M30 26h130v32h68v-26h110v40h68v-42h200M40 143h94v-34h90v37h140v-42h95v39h111M92 26v43h-42v38m210-75v37h70m91 0v41m109-82v37h55" />
          <path className="robotics-map__route" d="M64 126c47-2 42-64 96-64s53 41 110 41 52-55 104-55 57 43 112 43 46-36 86-36" />
          <circle className="robotics-map__pose" cx="64" cy="126" r="7" />
          <circle className="robotics-map__goal" cx="572" cy="55" r="7" />
          <g className="robotics-map__points"><circle cx="185" cy="50" r="2" /><circle cx="192" cy="58" r="2" /><circle cx="199" cy="52" r="2" /><circle cx="390" cy="102" r="2" /><circle cx="398" cy="109" r="2" /><circle cx="406" cy="103" r="2" /></g>
        </svg>
        <div className="robotics-navigation__map-labels"><span>ROBOT POSE</span><span>GOAL</span></div>
      </div>
    </div>
  );
}

function SimulationVisual() {
  return (
    <div className="robotics-simulation" role="img" aria-label="Representative simulated robot environment with a virtual route, obstacle zones, and sensor labels">
      <div className="robotics-visual__header">
        <span className="mono">GAZEBO / DIGITAL TWIN</span>
        <span className="robotics-visual__tag">SAMPLE ENVIRONMENT</span>
      </div>
      <div className="robotics-simulation__world">
        <svg viewBox="0 0 640 250" preserveAspectRatio="none" aria-hidden="true">
          <path className="robotics-world__structure" d="M20 24h150v55H90v54h105v92H25m220-201v55h87V27h92v62h-57v69h113v68H233m187-199h194v48h-78v66h94v85m-240-98h-67v56" />
          <path className="robotics-world__route" d="M48 204c45 0 35-110 96-110s50 94 112 94 59-115 127-115 51 84 118 84 61-81 101-81" />
          <circle className="robotics-world__sensor" cx="257" cy="188" r="18" />
          <circle className="robotics-world__sensor-ring" cx="257" cy="188" r="42" />
          <path className="robotics-world__beam" d="M257 188L221 165M257 188l40-24M257 188l15 42" />
          <circle className="robotics-world__goal" cx="602" cy="76" r="7" />
        </svg>
        <span className="robotics-simulation__axis mono">X / Y MAP · SENSOR VIEW</span>
        <span className="robotics-simulation__model mono">URDF MODEL / SAMPLE</span>
      </div>
      <div className="robotics-simulation__sensors">
        <span>Camera</span><span>LiDAR</span><span>IMU</span><span>GPS</span>
      </div>
    </div>
  );
}

function HardwareVisual() {
  return (
    <div className="robotics-hardware" role="img" aria-label="Representative stock photograph of a quadcopter drone with a caption clarifying it is not a project deployment">
      <div className="robotics-visual__header">
        <span className="mono">AERIAL SYSTEMS / REFERENCE</span>
        <span className="robotics-visual__tag">REPRESENTATIVE PHOTO</span>
      </div>
      <div className="robotics-hardware__photo">
        <Image
          src="/assets/img/photo-f69306462-960.jpg"
          alt="Representative stock photograph of a quadcopter drone in flight"
          width={960}
          height={640}
          sizes="(min-width: 1024px) 48vw, 100vw"
          className="robotics-hardware__image"
        />
      </div>
      <div className="robotics-hardware__caption">
        <span>Stock reference image · not a completed project</span>
        <span className="mono">FLIGHT CONTROL · TELEMETRY · GROUND STATION</span>
      </div>
    </div>
  );
}

function CategoryVisual({ visual }: { visual: (typeof CATEGORIES)[number]["visual"] }) {
  if (visual === "navigation") return <NavigationVisual />;
  if (visual === "simulation") return <SimulationVisual />;
  return <HardwareVisual />;
}

export function RoboticsCatalogue({ tools }: { tools: readonly string[] }) {
  return (
    <section className="section robotics-catalogue" aria-label="Robotics and autonomous systems solutions">
      <div className="wrap grid gap-12">
        <SectionHead
          eyebrow="Robotics & Autonomous Systems"
          title="Engineering Machines That Think, Navigate and Act."
          lead="From autonomous navigation and robotic perception to simulation environments and aerial platforms, we engineer intelligent systems that interact with and operate in the physical world."
          className="[&>h2]:max-w-[25ch]"
        />
        <div className="robotics-catalogue__tools">
          <p className="mono text-[11px] uppercase tracking-[0.08em] text-faint">Tools used across robotics engineering</p>
          <ul className="flex flex-wrap gap-2">
            {tools.map((tool) => <li className="chip chip-mono" key={tool}>{tool}</li>)}
          </ul>
        </div>
      </div>

      <div className="wrap">
        {CATEGORIES.map((category, index) => (
          <article
            className={`robotics-category ${index % 2 ? "robotics-category--reverse" : ""}`}
            id={`robotics-solutions-${category.index}`}
            key={category.index}
            aria-labelledby={`robotics-solutions-title-${category.index}`}
          >
            <div className="robotics-category__feature">
              <div className="robotics-category__copy">
                <p className="robotics-category__number mono">{category.index}</p>
                <h3 id={`robotics-solutions-title-${category.index}`} className="h2">{category.title}</h3>
                <p className="text-[16px] leading-relaxed text-muted">{category.description}</p>
                <Link
                  href="/contact?service=robotics-drones"
                  className="robotics-category__cta"
                  aria-label={`Discuss ${category.title}`}
                >
                  Discuss this solution <Arrow />
                </Link>
              </div>
              <div className="robotics-category__visual">
                <div className="robotics-preview frame">
                  <figure className="robotics-preview__figure">
                    <CategoryVisual visual={category.visual} />
                  </figure>
                  <details className="robotics-preview__details">
                    <summary>
                      <span>View representative system detail</span>
                      <span className="robotics-preview__toggle" aria-hidden="true">+</span>
                    </summary>
                    <p>{category.example}</p>
                  </details>
                </div>
              </div>
            </div>

            <ol className="robotics-capabilities">
              {category.capabilities.map((capability, capabilityIndex) => (
                <li className="robotics-capability" key={capability.title}>
                  <span className="robotics-capability__index mono">{String(capabilityIndex + 1).padStart(2, "0")}</span>
                  <details className="robotics-capability__details">
                    <summary className="robotics-capability__summary">
                      <span role="heading" aria-level={4} className="h3">{capability.title}</span>
                      <span className="robotics-capability__toggle" aria-hidden="true">+</span>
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
