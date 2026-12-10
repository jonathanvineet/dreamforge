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
