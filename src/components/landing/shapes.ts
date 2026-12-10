import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* Point clouds for the forge story. Every shape returns exactly n points (x, y, z), sized to roughly ±2.5 by ±1.5,
   so the particles can fly from one to the next. */

type Seg = [number, number, number, number];

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Spread n points along line segments, by length, with a little thickness. */
function alongSegs(segs: Seg[], n: number, jitter = 0.012) {
  const out = new Float32Array(n * 3);
  const cum: number[] = [];
  let total = 0;
  for (const s of segs) { total += Math.hypot(s[2] - s[0], s[3] - s[1]); cum.push(total); }
  for (let i = 0; i < n; i++) {
    const r = Math.random() * total;
    let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; }
    const s = segs[lo], t = Math.random();
    out[i * 3] = s[0] + (s[2] - s[0]) * t + (Math.random() - 0.5) * jitter;
    out[i * 3 + 1] = s[1] + (s[3] - s[1]) * t + (Math.random() - 0.5) * jitter;
    out[i * 3 + 2] = (Math.random() - 0.5) * jitter * 4;
  }
  return out;
}

const rect = (S: Seg[], x0: number, y0: number, x1: number, y1: number) => { S.push([x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]); };
const circle = (S: Seg[], cx: number, cy: number, r: number, steps = 14) => {
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2, b = ((i + 1) / steps) * Math.PI * 2;
    S.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(b) * r, cy + Math.sin(b) * r]);
  }
};

/** Deep space: the intro's starfield, and where the story ends. */
export function stars(n: number) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    out[i * 3] = (Math.random() - 0.5) * 18;
    out[i * 3 + 1] = (Math.random() - 0.5) * 11;
    out[i * 3 + 2] = -7 + Math.random() * 8;
  }
  return out;
}

/** The DF mark, read from the logo file's pixels. */
export async function logo(n: number, src = "/brand/df-mark.png") {
  const img = new Image();
  img.src = src;
  await img.decode();
  const W = 300, H = Math.round((img.height / img.width) * W);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, W, H);
  const data = ctx.getImageData(0, 0, W, H).data;
  const on: number[] = [];
  for (let i = 0; i < W * H; i++) if (data[i * 4 + 3] > 140) on.push(i);
  const out = new Float32Array(n * 3);
  const unit = 3.0 / W;
  for (let i = 0; i < n; i++) {
    const p = on[(Math.random() * on.length) | 0];
    const x = (p % W) + Math.random(), y = Math.floor(p / W) + Math.random();
    out[i * 3] = (x - W / 2) * unit;
    out[i * 3 + 1] = -(y - H / 2) * unit;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.12;
  }
  return out;
}

/** The anvil, sampled from its surfaces and cut into horizontal scan lines like the intro's line drawing.
 *  Also returns where the hammer lands. */
export function anvil(n: number) {
  const body = new THREE.Shape();
  body.moveTo(-1.05, 0.98); body.lineTo(0.78, 0.98); body.lineTo(0.78, 0.7);
  body.bezierCurveTo(0.55, 0.62, 0.42, 0.52, 0.42, 0.36);
  body.lineTo(-0.48, 0.36);
  body.bezierCurveTo(-0.48, 0.55, -0.7, 0.66, -1.05, 0.7);
  body.closePath();
  const g1 = new THREE.ExtrudeGeometry(body, { depth: 0.6, bevelEnabled: false, curveSegments: 20 });
  g1.translate(0, 0, -0.3);
  const g2 = new THREE.ConeGeometry(0.27, 1.15, 32, 1, true);
  g2.rotateZ(-Math.PI / 2); g2.translate(1.34, 0.86, 0);
  const g3 = new THREE.BoxGeometry(0.9, 0.22, 0.5); g3.translate(-0.03, 0.25, 0);
  const foot = new THREE.Shape();
  foot.moveTo(-0.95, 0); foot.lineTo(0.9, 0); foot.lineTo(0.62, 0.16); foot.lineTo(-0.66, 0.16); foot.closePath();
  const g4 = new THREE.ExtrudeGeometry(foot, { depth: 0.82, bevelEnabled: false });
  g4.translate(0, 0, -0.41);
  const parts = [g1, g2, g3, g4].map((g) => {
    const ng = (g.index ? g.toNonIndexed() : g);
    const keep = new THREE.BufferGeometry();
    keep.setAttribute("position", ng.getAttribute("position"));
    keep.setAttribute("normal", ng.getAttribute("normal") ?? new THREE.BufferAttribute(new Float32Array(ng.getAttribute("position").count * 3), 3));
    return keep;
  });
  const merged = mergeGeometries(parts)!;
  merged.computeBoundingBox();
  const bb = merged.boundingBox!;
  const cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2;
  const s = 4.1 / (bb.max.x - bb.min.x);

  const sampler = new MeshSurfaceSampler(new THREE.Mesh(merged)).build();
  const v = new THREE.Vector3();
  const out = new Float32Array(n * 3);
  const step = 0.05;
  for (let i = 0; i < n; i++) {
    sampler.sample(v);
    const x = (v.x - cx) * s, y = (v.y - cy) * s, z = v.z * s;
    // the working face stays a solid plane; everything below it becomes scan lines
    const isTop = v.y > 0.975;
    out[i * 3] = x;
    out[i * 3 + 1] = isTop ? y : Math.round(y / step) * step;
    out[i * 3 + 2] = z;
  }
  [g1, g2, g3, g4, merged, ...parts].forEach((g) => g.dispose());
  return { points: out, strike: new THREE.Vector3((-0.2 - cx) * s, (0.98 - cy) * s, 0) };
}

/** The hammer as its own small cloud: head at the origin's left, the pivot (the hand) at the origin. */
export function hammer(n: number) {
  const out = new Float32Array(n * 3);
  const L = 1.55;
  for (let i = 0; i < n; i++) {
    if (i < n * 0.62) {
      // head: a box 0.34 wide, 0.6 tall, 0.34 deep, centred at (-L, 0.3) so its striking face is at y = 0
      const f = (Math.random() * 6) | 0;
      let x = (Math.random() - 0.5) * 0.34, y = Math.random() * 0.6, z = (Math.random() - 0.5) * 0.34;
      if (f === 0) x = 0.17; else if (f === 1) x = -0.17; else if (f === 2) z = 0.17; else if (f === 3) z = -0.17; else if (f === 4) y = 0; else y = 0.6;
      out[i * 3] = -L + x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
    } else {
      // handle: from the head to the hand
      const t = Math.random(), a = Math.random() * Math.PI * 2, r = 0.05 + t * 0.012;
      out[i * 3] = -L + 0.17 + t * (L - 0.17); out[i * 3 + 1] = 0.3 + Math.cos(a) * r; out[i * 3 + 2] = Math.sin(a) * r;
    }
  }
  return out;
}

/** A circuit board: a chip, its pins, and traces running out to pads at 45° bends. */
export function circuit(n: number) {
  const r = rng(11);
  const S: Seg[] = [];
  rect(S, -2.6, -1.5, 2.6, 1.5);
  rect(S, -0.52, -0.52, 0.52, 0.52);
  rect(S, -0.4, -0.4, 0.4, 0.4);
  circle(S, -0.27, 0.27, 0.05);
  const pins = 7;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < pins; i++) {
      const t = -0.42 + (i * 0.84) / (pins - 1);
      const start = side === 0 ? [0.52, t, 1, 0] : side === 1 ? [-0.52, t, -1, 0] : side === 2 ? [t, 0.52, 0, 1] : [t, -0.52, 0, -1];
      const [dx, dy] = [start[2], start[3]];
      let [x, y] = [start[0], start[1]];
      const pts: [number, number][] = [[x, y]];
      const a = 0.08 + r() * (dx ? 0.45 : 0.12); x += dx * a; y += dy * a; pts.push([x, y]);
      const sgn = t >= 0 ? 1 : -1, b = 0.08 + r() * (dx ? 0.4 : 0.2);
      if (dx) { x += dx * b; y += sgn * b; } else { x += sgn * b * 1.6; y += dy * b; }
      pts.push([x, y]);
      const c = 0.2 + r() * (dx ? 1.1 : 0.35); x += dx * c; y += dy * c;
      x = Math.max(-2.45, Math.min(2.45, x)); y = Math.max(-1.36, Math.min(1.36, y));
      pts.push([x, y]);
      for (let k = 0; k < pts.length - 1; k++) S.push([pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]]);
      circle(S, x, y, 0.05, 10);
    }
  }
  // a few small parts on the board
  for (const [x, y] of [[-1.9, 1.05], [1.75, -1.05], [1.9, 1.0], [-1.8, -1.0]]) rect(S, x - 0.16, y - 0.07, x + 0.16, y + 0.07);
  return alongSegs(S, n, 0.014);
}

/** An editor window with lines of code: software, drawn the way the intro draws it. */
export function code(n: number) {
  const r = rng(5);
  const S: Seg[] = [];
  rect(S, -2.4, -1.45, 2.4, 1.45);
  S.push([-2.4, 1.12, 2.4, 1.12]);
  circle(S, -2.18, 1.29, 0.05, 10); circle(S, -2.0, 1.29, 0.05, 10); circle(S, -1.82, 1.29, 0.05, 10);
  S.push([-1.62, -1.45, -1.62, 1.12]); // the file list's edge
  for (let i = 0; i < 6; i++) S.push([-2.25, 0.9 - i * 0.2, -2.25 + 0.3 + r() * 0.35, 0.9 - i * 0.2]);
  const indents = [0, 1, 2, 2, 3, 3, 2, 1, 1, 2, 2, 1, 0];
  indents.forEach((ind, i) => {
    const y = 0.9 - i * 0.18;
    let x = -1.4 + ind * 0.24;
    const words = 2 + ((r() * 4) | 0);
    for (let w = 0; w < words && x < 2.0; w++) {
      const len = 0.12 + r() * 0.5;
      S.push([x, y, Math.min(2.2, x + len), y]);
      x += len + 0.1;
    }
  });
  return alongSegs(S, n, 0.016);
}

/** A 3D-printed vase, built from its layer lines. */
export function vase(n: number) {
  const out = new Float32Array(n * 3);
  const layers = 64, step = 2.7 / layers;
  for (let i = 0; i < n; i++) {
    const L = (Math.random() * layers) | 0;
    const y = -1.35 + L * step;
    const th = Math.random() * Math.PI * 2;
    const r = 0.62 + 0.11 * Math.cos(6 * th + y * 2.3) + 0.3 * Math.sin((y + 1.35) * 1.25);
    out[i * 3] = Math.cos(th) * r;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = Math.sin(th) * r;
  }
  return out;
}

/** A constellation: nodes joined to their nearest neighbours, as in the intro's corner. AI and automation. */
export function network(n: number) {
  const r = rng(23);
  const nodes: [number, number][] = [];
  while (nodes.length < 34) {
    const p: [number, number] = [(r() - 0.5) * 5, (r() - 0.5) * 2.9];
    if (nodes.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.45)) nodes.push(p);
  }
  const S: Seg[] = [];
  const seen = new Set<string>();
  nodes.forEach((p, i) => {
    const near = nodes.map((q, j) => [Math.hypot(q[0] - p[0], q[1] - p[1]), j] as const).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 3);
    for (const [, j] of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      S.push([p[0], p[1], nodes[j][0], nodes[j][1]]);
    }
    circle(S, p[0], p[1], 0.06, 10);
  });
  return alongSegs(S, n, 0.012);
}

/* ── more shapes, one family for every page ─────────────────────────────────────────────────────────────── */

/** Give flat line work a little depth: each point sits on the front or the back face. */
function thicken(a: Float32Array, depth: number) {
  for (let i = 2; i < a.length; i += 3) a[i] += Math.random() < 0.5 ? -depth : depth;
  return a;
}
/** Spread n points along 3D segments by length. */
function along3(segs: [number, number, number, number, number, number][], n: number, jitter = 0.012) {
  const out = new Float32Array(n * 3);
  const cum: number[] = [];
  let total = 0;
  for (const s of segs) { total += Math.hypot(s[3] - s[0], s[4] - s[1], s[5] - s[2]); cum.push(total); }
  for (let i = 0; i < n; i++) {
    const r = Math.random() * total;
    let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; }
    const s = segs[lo], t = Math.random();
    out[i * 3] = s[0] + (s[3] - s[0]) * t + (Math.random() - 0.5) * jitter;
    out[i * 3 + 1] = s[1] + (s[4] - s[1]) * t + (Math.random() - 0.5) * jitter;
    out[i * 3 + 2] = s[2] + (s[5] - s[2]) * t + (Math.random() - 0.5) * jitter;
  }
  return out;
}
type Seg3 = [number, number, number, number, number, number];
const ring3 = (S: Seg3[], cx: number, cy: number, cz: number, r: number, plane: "xy" | "xz", steps = 28, sy = 1) => {
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2, b = ((i + 1) / steps) * Math.PI * 2;
    if (plane === "xy") S.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * sy, cz, cx + Math.cos(b) * r, cy + Math.sin(b) * r * sy, cz]);
    else S.push([cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r, cx + Math.cos(b) * r, cy, cz + Math.sin(b) * r]);
  }
};
function tiltX(a: Float32Array, ang: number) {
  const c = Math.cos(ang), s = Math.sin(ang);
  for (let i = 0; i < a.length; i += 3) { const y = a[i + 1], z = a[i + 2]; a[i + 1] = c * y - s * z; a[i + 2] = s * y + c * z; }
  return a;
}

function gearSegs(S: Seg[], cx: number, cy: number, R: number, teeth: number, phase = 0) {
  const d = R * 0.16;
  for (let i = 0; i < teeth; i++) {
    const a = phase + (i / teeth) * Math.PI * 2, w = (Math.PI * 2) / teeth;
    const pts = [[R - d, a], [R, a + w * 0.18], [R, a + w * 0.42], [R - d, a + w * 0.6], [R - d, a + w]].map(([r, t]) => [cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
    for (let k = 0; k < pts.length - 1; k++) S.push([pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]]);
  }
  circle(S, cx, cy, R * 0.32, 22);
  circle(S, cx, cy, R * 0.6, 30);
  for (let k = 0; k < 6; k++) { const a = phase + (k / 6) * Math.PI * 2; S.push([cx + Math.cos(a) * R * 0.32, cy + Math.sin(a) * R * 0.32, cx + Math.cos(a) * R * 0.6, cy + Math.sin(a) * R * 0.6]); }
}
/** Two gears in mesh: design and mechanics. */
export function gears(n: number) {
  const S: Seg[] = [];
  gearSegs(S, -0.75, -0.1, 1.35, 16);
  gearSegs(S, 1.35, 0.55, 0.8, 10, 0.16);
  return thicken(alongSegs(S, n, 0.012), 0.14);
}

/** A quadcopter seen from above and in front: body, arms, four rotor rings. */
export function drone(n: number) {
  const S: Seg3[] = [];
  const b = 0.32;
  for (const [x0, z0, x1, z1] of [[-b, -b, b, -b], [b, -b, b, b], [b, b, -b, b], [-b, b, -b, -b]]) { S.push([x0, 0.08, z0, x1, 0.08, z1], [x0, -0.08, z0, x1, -0.08, z1]); }
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    S.push([sx * b, 0, sz * b, sx * 1.15, 0.06, sz * 1.15]);
    ring3(S, sx * 1.15, 0.16, sz * 1.15, 0.6, "xz", 34);
    ring3(S, sx * 1.15, 0.16, sz * 1.15, 0.08, "xz", 10);
    S.push([sx * 1.15, -0.05, sz * 1.15, sx * 1.15, 0.16, sz * 1.15]);
    S.push([sx * 0.25, -0.08, sz * 0.25, sx * 0.4, -0.45, sz * 0.4]);
  }
  ring3(S, 0, -0.08, 0.38, 0.07, "xy", 10); // camera
  return tiltX(along3(S, n), 0.62);
}

/** A robot arm in profile: base, shoulder, elbow, wrist and gripper. */
export function arm(n: number) {
  const S: Seg[] = [];
  const link = (x0: number, y0: number, x1: number, y1: number, w: number) => {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = (-dy / L) * w, ny = (dx / L) * w;
    S.push([x0 + nx, y0 + ny, x1 + nx, y1 + ny], [x0 - nx, y0 - ny, x1 - nx, y1 - ny]);
  };
  S.push([-2.0, -1.4, -0.4, -1.4], [-1.85, -1.4, -1.7, -1.1], [-0.55, -1.4, -0.7, -1.1], [-1.7, -1.1, -0.7, -1.1]);
  const J = [[-1.2, -0.85], [-0.5, 0.75], [1.15, 0.35], [1.75, -0.1]];
  link(J[0][0], J[0][1], J[1][0], J[1][1], 0.17);
  link(J[1][0], J[1][1], J[2][0], J[2][1], 0.13);
  link(J[2][0], J[2][1], J[3][0], J[3][1], 0.09);
  [0.28, 0.24, 0.19, 0.12].forEach((r, i) => { circle(S, J[i][0], J[i][1], r, 22); circle(S, J[i][0], J[i][1], r * 0.4, 12); });
  S.push([1.75, -0.1, 2.15, 0.12], [2.15, 0.12, 2.45, -0.05], [1.75, -0.1, 2.1, -0.4], [2.1, -0.4, 2.4, -0.3]);
  return thicken(alongSegs(S, n, 0.012), 0.15);
}

/** A machined block in CAD: a wireframe box with a bore and a dimension line. */
export function cube(n: number) {
  const S: Seg3[] = [];
  const x = 1.3, y = 0.85, z = 0.95;
  const v = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]];
  [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([a, b]) => S.push([...v[a], ...v[b]] as Seg3));
  ring3(S, 0.1, 0, z, 0.45, "xy", 34);
  ring3(S, 0.1, 0, -z, 0.45, "xy", 34);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; S.push([0.1 + Math.cos(a) * 0.45, Math.sin(a) * 0.45, z, 0.1 + Math.cos(a) * 0.45, Math.sin(a) * 0.45, -z]); }
  S.push([-x, -y - 0.35, z, x, -y - 0.35, z], [-x, -y - 0.25, z, -x, -y - 0.45, z], [x, -y - 0.25, z, x, -y - 0.45, z]);
  const out = along3(S, n);
  // turn it three-quarters on, the way CAD shows a part
  const c = Math.cos(0.6), s = Math.sin(0.6);
  for (let i = 0; i < out.length; i += 3) { const px = out[i], pz = out[i + 2]; out[i] = c * px + s * pz; out[i + 2] = -s * px + c * pz; }
  return tiltX(out, 0.35);
}

/** A globe of latitude and longitude, with Chennai marked. */
export function globe(n: number) {
  const S: Seg3[] = [];
  const R = 1.45;
  for (let lat = -60; lat <= 60; lat += 30) { const a = (lat * Math.PI) / 180; ring3(S, 0, Math.sin(a) * R, 0, Math.cos(a) * R, "xz", 48); }
  for (let lon = 0; lon < 180; lon += 30) {
    const a = (lon * Math.PI) / 180;
    for (let i = 0; i < 40; i++) {
      const t0 = (i / 40) * Math.PI * 2, t1 = ((i + 1) / 40) * Math.PI * 2;
      S.push([Math.cos(t0) * R * Math.cos(a), Math.sin(t0) * R, Math.cos(t0) * R * Math.sin(a), Math.cos(t1) * R * Math.cos(a), Math.sin(t1) * R, Math.cos(t1) * R * Math.sin(a)]);
    }
  }
  const out = along3(S, Math.floor(n * 0.88));
  // Chennai, 13°N 80°E, facing the viewer: a dense mark and a ring
  const lat = (13 * Math.PI) / 180;
  const px = 0.25, py = Math.sin(lat) * R, pz = Math.sqrt(R * R - px * px - py * py);
  const rest = n - Math.floor(n * 0.88);
  const mark = new Float32Array(rest * 3);
  for (let i = 0; i < rest; i++) {
    const ring = i % 3 === 0, a = Math.random() * Math.PI * 2, r = ring ? 0.22 : Math.random() * 0.07;
    mark.set([px + Math.cos(a) * r, py + Math.sin(a) * r, pz + 0.02], i * 3);
  }
  const all = new Float32Array(n * 3);
  all.set(out); all.set(mark, out.length);
  return all;
}

/** A sensor reading: axes, a threshold, a live line. */
export function wave(n: number) {
  const S: Seg[] = [];
  S.push([-2.4, -1.3, 2.4, -1.3], [-2.4, -1.3, -2.4, 1.3]);
  for (let x = -2.0; x <= 2.4; x += 0.4) S.push([x, -1.3, x, -1.38]);
  for (let x = -2.4; x < 2.4; x += 0.22) S.push([x, 0.55, x + 0.11, 0.55]);
  let px = -2.3, py = -0.6;
  for (let i = 1; i <= 80; i++) {
    const x = -2.3 + (i / 80) * 4.6;
    const y = -0.6 + Math.sin(i * 0.33) * 0.35 + Math.sin(i * 0.11) * 0.25 + (i > 62 ? (i - 62) * 0.06 : 0);
    S.push([px, py, x, y]); px = x; py = y;
  }
  circle(S, px, py, 0.1, 14);
  circle(S, px, py, 0.22, 20);
  return alongSegs(S, n, 0.014);
}

/** A dashboard: tiles, bars and a trend line. */
export function bars(n: number) {
  const S: Seg[] = [];
  rect(S, -2.5, -1.45, 2.5, 1.45);
  [-2.3, -0.75, 0.8].forEach((x) => rect(S, x, 0.75, x + 1.4, 1.25));
  const h = [0.45, 0.8, 0.6, 1.1, 0.9, 1.35, 1.6];
  h.forEach((v, i) => { const x = -2.25 + i * 0.36; rect(S, x, -1.25, x + 0.22, -1.25 + v); });
  let px = 0.35, py = -0.9;
  [[0.8, -0.55], [1.25, -0.75], [1.7, -0.2], [2.25, 0.35]].forEach(([x, y]) => { S.push([px, py, x, y]); circle(S, x, y, 0.06, 10); px = x; py = y; });
  S.push([0.3, -1.25, 2.35, -1.25]);
  return alongSegs(S, n, 0.014);
}

/** A shopping bag with a tag. */
export function bag(n: number) {
  const S: Seg3[] = [];
  const f = 0.45;
  const front = [[-1.05, -1.3], [1.05, -1.3], [1.25, 0.75], [-1.25, 0.75]];
  for (let k = 0; k < 4; k++) { const a = front[k], b = front[(k + 1) % 4]; S.push([a[0], a[1], f, b[0], b[1], f], [a[0], a[1], -f, b[0], b[1], -f]); }
  for (const p of front) S.push([p[0], p[1], f, p[0], p[1], -f]);
  for (let i = 0; i < 24; i++) {
    const a0 = Math.PI * (i / 24), a1 = Math.PI * ((i + 1) / 24);
    S.push([Math.cos(a0) * 0.55, 0.75 + Math.sin(a0) * 0.62, f, Math.cos(a1) * 0.55, 0.75 + Math.sin(a1) * 0.62, f]);
  }
  S.push([0.7, 0.2, f, 1.7, -0.3, f]);
  ring3(S, 1.85, -0.35, f, 0.2, "xy", 16);
  const out = along3(S, n);
  const c = Math.cos(0.5), s = Math.sin(0.5);
  for (let i = 0; i < out.length; i += 3) { const px = out[i], pz = out[i + 2]; out[i] = c * px + s * pz; out[i + 2] = -s * px + c * pz; }
  return out;
}

/** A 3D printer at work: frame, gantry, nozzle and a part half printed on the bed. */
export function printer(n: number) {
  const S: Seg[] = [];
  rect(S, -1.9, -1.45, 1.9, 1.45);
  S.push([-1.9, 1.15, 1.9, 1.15], [-1.75, -1.15, 1.75, -1.15], [-1.75, -1.05, 1.75, -1.05]);
  S.push([-1.9, 0.45, 1.9, 0.45], [-1.9, 0.35, 1.9, 0.35]);
  rect(S, -0.25, 0.2, 0.25, 0.6);
  S.push([-0.12, 0.2, 0, 0.02], [0.12, 0.2, 0, 0.02]);
  for (let y = -1.0; y <= -0.12; y += 0.06) {
    const w = 0.75 + Math.sin((y + 1) * 2.6) * 0.18;
    S.push([-w, y, w, y]);
  }
  return thicken(alongSegs(S, n, 0.012), 0.12);
}

/** Two speech bubbles: a conversation. */
export function chat(n: number) {
  const S: Seg[] = [];
  const bubble = (x0: number, y0: number, x1: number, y1: number, r: number, tail: number) => {
    S.push([x0 + r, y0, x1 - r, y0], [x1, y0 + r, x1, y1 - r], [x1 - r, y1, x0 + r, y1], [x0, y1 - r, x0, y0 + r]);
    for (const [cx, cy, a0] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI], [x1 - r, y0 + r, Math.PI * 1.5]]) {
      for (let i = 0; i < 6; i++) { const a = a0 + (i / 6) * (Math.PI / 2), b = a0 + ((i + 1) / 6) * (Math.PI / 2); S.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(b) * r, cy + Math.sin(b) * r]); }
    }
    S.push([x0 + tail, y0, x0 + tail - 0.25, y0 - 0.4], [x0 + tail - 0.25, y0 - 0.4, x0 + tail + 0.3, y0]);
  };
  bubble(-2.3, -0.2, 0.9, 1.4, 0.3, 0.6);
  bubble(-0.3, -1.45, 2.4, -0.35, 0.25, 2.0);
  [-1.2, -0.7, -0.2].forEach((x) => circle(S, x, 0.6, 0.09, 12));
  S.push([0.1, -0.75, 1.9, -0.75], [0.1, -1.0, 1.3, -1.0]);
  return thicken(alongSegs(S, n, 0.012), 0.08);
}

/** A location pin over rings on the ground. */
export function pin(n: number) {
  const S: Seg3[] = [];
  const top = 0.55, R = 0.75;
  for (let i = 0; i < 36; i++) {
    const a0 = -0.35 + (i / 36) * (Math.PI + 0.7), a1 = -0.35 + ((i + 1) / 36) * (Math.PI + 0.7);
    S.push([Math.cos(a0) * R, top + Math.sin(a0) * R, 0, Math.cos(a1) * R, top + Math.sin(a1) * R, 0]);
  }
  S.push([Math.cos(-0.35) * R, top + Math.sin(-0.35) * R, 0, 0, -1.0, 0], [Math.cos(Math.PI + 0.35) * R, top + Math.sin(Math.PI + 0.35) * R, 0, 0, -1.0, 0]);
  ring3(S, 0, top, 0, 0.3, "xy", 20);
  [0.35, 0.8, 1.3, 1.9].forEach((r) => ring3(S, 0, -1.05, 0, r, "xz", 44));
  return tiltX(along3(S, n), 0.25);
}

/** A shield with a check: security and testing. */
export function shield(n: number) {
  const S: Seg[] = [];
  const outline = (k: number) => {
    // the right half, from the top centre down the side to the point; the left half mirrors it
    const P: [number, number][] = [[0, 1.4 * k], [1.2 * k, 1.0 * k], [1.2 * k, 0.1 * k]];
    for (let i = 1; i <= 12; i++) { const t = i / 12; P.push([1.2 * k * (1 - t) * (1 - t * 0.2), 0.1 * k - t * 1.45 * k]); }
    const L = P.map(([x, y]) => [-x, y] as [number, number]).reverse();
    const all = [...P, ...L.slice(1)];
    for (let i = 0; i < all.length - 1; i++) S.push([all[i][0], all[i][1], all[i + 1][0], all[i + 1][1]]);
  };
  outline(1);
  outline(0.82);
  S.push([-0.5, 0.05, -0.12, -0.35], [-0.12, -0.35, 0.6, 0.5]);
  return thicken(alongSegs(S, n, 0.014), 0.1);
}

/** A checklist: rows, boxes, ticks. */
export function checklist(n: number) {
  const S: Seg[] = [];
  rect(S, -2.0, -1.45, 2.0, 1.45);
  for (let i = 0; i < 5; i++) {
    const y = 0.95 - i * 0.55;
    rect(S, -1.7, y - 0.17, -1.36, y + 0.17);
    if (i < 4) S.push([-1.65, y, -1.53, y - 0.12], [-1.53, y - 0.12, -1.38, y + 0.14]);
    S.push([-1.1, y, -1.1 + 1.2 + ((i * 37) % 10) / 10, y]);
  }
  return thicken(alongSegs(S, n, 0.014), 0.08);
}

/** A light bulb: the idea at the start of a project. */
export function bulb(n: number) {
  const S: Seg[] = [];
  for (let i = 0; i < 40; i++) {
    const a0 = -0.75 + (i / 40) * (Math.PI + 1.5), a1 = -0.75 + ((i + 1) / 40) * (Math.PI + 1.5);
    S.push([Math.cos(a0) * 0.95, 0.35 + Math.sin(a0) * 0.95, Math.cos(a1) * 0.95, 0.35 + Math.sin(a1) * 0.95]);
  }
  const ax = Math.cos(-0.75) * 0.95, ay = 0.35 + Math.sin(-0.75) * 0.95;
  S.push([ax, ay, 0.38, -0.75], [-ax, ay, -0.38, -0.75]);
  for (let k = 0; k < 4; k++) S.push([-0.38, -0.8 - k * 0.14, 0.38, -0.8 - k * 0.14]);
  S.push([-0.3, -1.25, 0.3, -1.25]);
  S.push([-0.2, -0.7, -0.2, 0.2], [0.2, -0.7, 0.2, 0.2], [-0.2, 0.2, -0.1, 0.4], [-0.1, 0.4, 0, 0.2], [0, 0.2, 0.1, 0.4], [0.1, 0.4, 0.2, 0.2]);
  for (let k = 0; k < 7; k++) { const a = Math.PI * (0.1 + (k / 6) * 0.8); S.push([Math.cos(a) * 1.2, 0.35 + Math.sin(a) * 1.2, Math.cos(a) * 1.55, 0.35 + Math.sin(a) * 1.55]); }
  return thicken(alongSegs(S, n, 0.014), 0.1);
}

/** A web app in a browser window: tabs, address bar, a hero block and a grid of cards. */
export function browser(n: number) {
  const S: Seg[] = [];
  rect(S, -2.5, -1.45, 2.5, 1.45);
  S.push([-2.5, 1.05, 2.5, 1.05]);
  rect(S, -2.35, 1.13, -1.2, 1.37); rect(S, -1.1, 1.13, 0.05, 1.37);
  rect(S, -1.0, 0.78, 1.9, 0.95);
  circle(S, -1.6, 0.86, 0.08, 10); circle(S, -1.95, 0.86, 0.08, 10);
  rect(S, -2.3, -0.05, 0.4, 0.6);
  S.push([-2.1, 0.4, -0.3, 0.4], [-2.1, 0.22, -0.9, 0.22]);
  rect(S, -2.1, 0.03, -1.3, 0.13);
  rect(S, 0.6, -0.05, 2.3, 0.6);
  [-2.3, -0.75, 0.8].forEach((x) => { rect(S, x, -1.3, x + 1.4, -0.25); S.push([x + 0.15, -0.5, x + 1.0, -0.5]); });
  return thicken(alongSegs(S, n, 0.013), 0.08);
}

/** A microcontroller package in perspective: body, die mark and two rows of legs. */
export function chip(n: number) {
  const S: Seg3[] = [];
  const x = 1.5, y = 0.2, z = 1.0;
  const v = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]];
  [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([a, b]) => S.push([...v[a], ...v[b]] as Seg3));
  ring3(S, -1.1, y, 0.6, 0.14, "xz", 14);
  for (let i = 0; i < 9; i++) {
    const px = -1.3 + i * 0.325;
    for (const sz of [1, -1]) {
      S.push([px, 0, sz * z, px, 0, sz * (z + 0.3)], [px, 0, sz * (z + 0.3), px, -0.45, sz * (z + 0.45)]);
      S.push([px + 0.1, 0, sz * z, px + 0.1, 0, sz * (z + 0.3)]);
    }
  }
  const out = along3(S, n);
  const c = Math.cos(0.45), s = Math.sin(0.45);
  for (let i = 0; i < out.length; i += 3) { const px = out[i], pz = out[i + 2]; out[i] = c * px + s * pz; out[i + 2] = -s * px + c * pz; }
  return tiltX(out, 0.55);
}

/** A vernier caliper measuring a part: precision. */
export function caliper(n: number) {
  const S: Seg[] = [];
  rect(S, -2.5, 0.25, 2.5, 0.65);
  for (let i = 0; i <= 40; i++) { const x = -2.3 + i * 0.115; S.push([x, 0.25, x, 0.25 + (i % 5 === 0 ? 0.2 : 0.1)]); }
  S.push([-2.5, 0.25, -2.5, -1.2], [-2.5, -1.2, -2.15, -1.2], [-2.15, -1.2, -2.15, 0.25]);
  S.push([-0.2, 0.75, 0.9, 0.75], [0.9, 0.75, 0.9, 0.15], [-0.2, 0.75, -0.2, -1.2], [-0.2, -1.2, 0.15, -1.2], [0.15, -1.2, 0.15, 0.15], [0.15, 0.15, 0.9, 0.15]);
  rect(S, -2.1, -0.95, -0.25, -0.2);
  circle(S, -1.18, -0.58, 0.2, 18);
  return thicken(alongSegs(S, n, 0.012), 0.1);
}
