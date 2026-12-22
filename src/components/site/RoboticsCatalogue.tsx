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

function RoboticsImageVisual({
  title,
  src,
  alt,
  width,
  height,
}: {
  title: string;
  src: string;
  alt: string;
  width: number;
  height: number;
}) {
  return (
    <div className="robotics-image-visual" role="group" aria-label={title}>
      <div className="robotics-visual__header">
        <span className="mono">{title}</span>
        <span className="robotics-visual__tag">VISUAL REFERENCE</span>
      </div>
      <div className="robotics-image-visual__media">
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes="(min-width: 1024px) 48vw, 100vw"
          className="robotics-image-visual__image"
        />
      </div>
      <p className="mono robotics-image-visual__caption">Representative engineering imagery · not a project claim</p>
    </div>
  );
}

function NavigationVisual() {
  return (
    <RoboticsImageVisual
      title="SLAM & LiDAR / AUTONOMOUS NAVIGATION"
      src="/assets/img/robotics/lidar-point-cloud.webp"
      alt="Colorized LiDAR point cloud reconstructing city streets and building facades"
      width={952}
      height={536}
    />
  );
}

function SimulationVisual() {
  return (
    <RoboticsImageVisual
      title="DIGITAL TWIN / WAREHOUSE OPERATIONS"
      src="/assets/img/robotics/warehouse-perception.webp"
      alt="Warehouse digital-twin visualization with facility views, route overlays, tracking markers, and an incident summary panel"
      width={1280}
      height={680}
    />
  );
}

function HardwareVisual() {
  return (
    <div className="robotics-hardware">
      <div className="robotics-visual__header">
        <span className="mono">AERIAL SYSTEMS / REFERENCE</span>
        <span className="robotics-visual__tag">REPRESENTATIVE PHOTO</span>
      </div>
      <div className="robotics-hardware__photo">
        <Image
          src="/assets/img/robotics/aerial-drone.webp"
          alt="Drone carrying an imaging payload in flight"
          width={678}
          height={452}
          sizes="(min-width: 1024px) 48vw, 100vw"
          className="robotics-hardware__image"
        />
      </div>
      <div className="robotics-hardware__caption">
        <span>Aerial platform · visual reference only</span>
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
