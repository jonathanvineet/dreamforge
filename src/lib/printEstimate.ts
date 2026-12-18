import type { BufferAttribute, InterleavedBufferAttribute } from "three";
import type { FilamentColor, LayerHeight } from "./cart";

// Instant print estimate in the browser, modelled on the presets the workshop actually prints with
// (OrcaSlicer, Creality Ender-5 Pro, 0.4 mm nozzle, Creality Generic PLA). The model is measured once when it loads;
// changing a setting only re-runs the arithmetic below. Staff confirm the real slice when they review the order.

/** What the estimate needs from the mesh, in millimetres. Measured once per model. */
export interface PrintGeometry {
  volume: number;       // mm³
  sideArea: number;     // surface area that becomes walls
  topArea: number;      // projected area of up-facing surfaces (top skins)
  bottomArea: number;   // projected area of down-facing surfaces (bottom skins)
  bedArea: number;      // area touching the build plate (first layer)
  supportVolume: number; // volume under steep overhangs, before support density
  height: number;
}

// Printer + filament (printer.json, "Creality Generic PLA- main.json").
const BED = { x: 220, y: 220, z: 300 };
const FILAMENT_DENSITY = 1.24; // g/cm³
const FLOW_RATIO = 0.98;
const MAX_VOLUMETRIC = 12;     // mm³/s
const MIN_LAYER_TIME = 8;      // s, slow_down_layer_time
const START_SECONDS = 300;     // heat-up, homing, purge
const LAYER_CHANGE_SECONDS = 1.2; // z move, retraction, wipe
const TRAVEL_OVERHEAD = 1.12;  // travel moves between islands and infill lines
const SUPPORT_DENSITY = 0.18;  // tree/normal supports plus interface
const OVERHANG_NZ = -0.7;      // faces steeper than ~45° need support

interface Profile {
  layer: number; firstLayer: number; walls: number; top: number; bottom: number;
  outerWidth: number; width: number;
  outer: number; inner: number; sparse: number; solid: number; topSurface: number; firstLayerSpeed: number; support: number;
  accel: number; outerAccel: number;
}

// 0.12 mm = "detail-fast", 0.20 mm = "fast-belts", 0.28 mm = draft built from fast-belts with 2 walls and thinner skins.
const PROFILES: Record<LayerHeight, Profile> = {
  "0.12mm": { layer: 0.12, firstLayer: 0.2, walls: 3, top: 5, bottom: 4, outerWidth: 0.42, width: 0.45,
    outer: 40, inner: 90, sparse: 120, solid: 100, topSurface: 60, firstLayerSpeed: 25, support: 80, accel: 1500, outerAccel: 1000 },
  "0.20mm": { layer: 0.2, firstLayer: 0.24, walls: 3, top: 5, bottom: 4, outerWidth: 0.42, width: 0.45,
    outer: 60, inner: 90, sparse: 120, solid: 100, topSurface: 60, firstLayerSpeed: 25, support: 80, accel: 1500, outerAccel: 1000 },
  "0.28mm": { layer: 0.28, firstLayer: 0.28, walls: 2, top: 4, bottom: 3, outerWidth: 0.42, width: 0.45,
    outer: 60, inner: 90, sparse: 120, solid: 100, topSurface: 60, firstLayerSpeed: 25, support: 80, accel: 1500, outerAccel: 1000 },
};

// Business pricing (unchanged rates): material per gram, machine time per hour, a fixed handling fee.
const RATE_PER_GRAM = 6.5;
const RATE_PER_HOUR = 25;
const HANDLING = 75;
const SPECIAL_COLOUR = 60;

export function fitsBed(x: number, y: number, z: number) {
  return Math.max(x, y) <= Math.min(BED.x, BED.y) && z <= BED.z;
}

/** Measures an STL's triangles (Z up, as printed). */
export function measureGeometry(positions: BufferAttribute | InterleavedBufferAttribute): PrintGeometry {
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.count; i++) {
    const z = positions.getZ(i);
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const ox = positions.getX(0), oy = positions.getY(0), oz = positions.getZ(0);
  const at = (i: number) => [positions.getX(i) - ox, positions.getY(i) - oy, positions.getZ(i) - oz];
  // Signed volume first: a mesh exported with inverted normals comes out negative, and then every face's "up" is
  // really "down". Knowing that before classifying keeps the bed contact and overhangs (support) right too.
  let volume = 0;
  for (let i = 0; i + 2 < positions.count; i += 3) {
    const [ax, ay, az] = at(i), [bx, by, bz] = at(i + 1), [cx, cy, cz] = at(i + 2);
    volume += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
  }
  const outward = volume < 0 ? -1 : 1;
  let sideArea = 0, topArea = 0, bottomArea = 0, bedArea = 0, supportVolume = 0;
  for (let i = 0; i + 2 < positions.count; i += 3) {
    const [ax, ay, az] = at(i), [bx, by, bz] = at(i + 1), [cx, cy, cz] = at(i + 2);
    // Face normal from the edges; its length is twice the triangle's area.
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const twice = Math.hypot(nx, ny, nz);
    if (!twice) continue;
    const area = twice / 2;
    const cosZ = outward * nz / twice;
    sideArea += area * Math.sqrt(Math.max(0, 1 - cosZ * cosZ));
    if (cosZ > 0) topArea += area * cosZ;
    else bottomArea -= area * cosZ;
    const lift = (az + bz + cz) / 3 + oz - minZ;
    if (cosZ < -0.98 && lift < 0.3) bedArea += area;
    else if (cosZ < OVERHANG_NZ && lift > 0.5) supportVolume += area * -cosZ * lift;
  }
  return { volume: Math.abs(volume), sideArea, topArea, bottomArea, bedArea, supportVolume, height: maxZ - minZ };
}

/** Seconds to extrude a path of `length` mm, limited by feed rate, flow and acceleration over typical segments. */
function pathSeconds(length: number, width: number, layer: number, speed: number, accel: number, segment: number) {
  const v = Math.min(speed, MAX_VOLUMETRIC / (width * layer));
  return length * (1 / v + v / (accel * segment));
}

export interface PrintEstimate { grams: number; hours: number; printTime: string; unit: number }

export function estimatePrint(g: PrintGeometry, infillPercent: number, layerHeight: LayerHeight, finishFee: number, colour: FilamentColor): PrintEstimate {
  const p = PROFILES[layerHeight];
  const h = p.layer;
  const layers = Math.max(1, Math.ceil((g.height - p.firstLayer) / h) + 1);
  const wallThickness = p.outerWidth + (p.walls - 1) * p.width;

  // Material by role, as the slicer splits it: walls, top and bottom skins, then sparse infill inside.
  let walls = g.sideArea * wallThickness;
  let topSkin = g.topArea * p.top * h;
  let bottomSkin = g.bottomArea * p.bottom * h;
  const shell = walls + topSkin + bottomSkin;
  if (shell > g.volume) { // thin parts are all shell
    const scale = g.volume / shell;
    walls *= scale; topSkin *= scale; bottomSkin *= scale;
  }
  const interior = Math.max(0, g.volume - walls - topSkin - bottomSkin);
  const density = infillPercent / 100;
  const infill = interior * density;
  const support = Math.min(g.supportVolume * SUPPORT_DENSITY, g.volume * 0.6);
  const extruded = walls + topSkin + bottomSkin + infill + support;
  const grams = Math.max(1, Math.round((extruded * FLOW_RATIO / 1000) * FILAMENT_DENSITY));

  // Time by role, at each role's preset speed.
  const outerShare = p.outerWidth / wallThickness;
  const topSurface = Math.min(topSkin, g.topArea * h);
  const solid = topSkin - topSurface + bottomSkin + (density >= 1 ? infill : 0);
  const sparse = density >= 1 ? 0 : infill;
  let seconds =
    pathSeconds(walls * outerShare / (p.outerWidth * h), p.outerWidth, h, p.outer, p.outerAccel, 30)
    + pathSeconds(walls * (1 - outerShare) / (p.width * h), p.width, h, p.inner, p.accel, 30)
    + pathSeconds(topSurface / (p.width * h), p.width, h, p.topSurface, p.accel, 20)
    + pathSeconds(solid / (p.width * h), p.width, h, p.solid, p.accel, 20)
    + pathSeconds(sparse / (p.width * h), p.width, h, p.sparse, p.accel, 25)
    + pathSeconds(support / (0.4 * h), 0.4, h, p.support, p.accel, 15);
  seconds *= TRAVEL_OVERHEAD;
  // First layer runs slowly; the difference on top of what it was counted at above.
  seconds += (g.bedArea / 0.5) * (1 / p.firstLayerSpeed - 1 / p.solid);
  seconds = Math.max(seconds, layers * MIN_LAYER_TIME) + layers * LAYER_CHANGE_SECONDS + START_SECONDS;

  const hours = seconds / 3600;
  const unit = Math.round(grams * RATE_PER_GRAM + hours * RATE_PER_HOUR + HANDLING + finishFee + (colour === "special" ? SPECIAL_COLOUR : 0));
  return { grams, hours: Math.round(hours * 100) / 100, printTime: formatDuration(seconds), unit };
}

function formatDuration(seconds: number) {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `~${minutes} min`;
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return m ? `~${h} h ${m} min` : `~${h} h`;
}
