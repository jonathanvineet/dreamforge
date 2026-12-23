import { buildShape, isShape } from "./dotShapes";

/* Which dot shape stands for each answer in the enquiry form, and the few shapes the rest of the site does not have.
   Labels match src/lib/enquiries.ts; an answer without an entry falls back to the cube. */

const SERVICE: Record<string, string> = {
  software: "code", "ai-automation": "network", "electronics-iot": "circuit", "robotics-drones": "arm",
  "cad-product-design": "caliper", fabrication: "printer", integrated: "gears", training: "bulb", unsure: "logo",
};
const PROJECT: Record<string, string> = {
  "Website or online store": "browser", "Internal business tool": "board", "ERP, CRM or billing": "bars", "Mobile or web app": "phone", "Improve an existing system": "gears",
  "AI assistant or chatbot": "chat", "Automate repetitive work": "gears", "Document or data processing": "doc:6", "Computer vision": "eye",
  "PCB or embedded device": "chip", "Sensor or monitoring system": "wave", "Smart home or IoT": "house",
  "Robot prototype": "arm", "Simulation or robot software": "globe", "Drone project": "drone",
  "3D model or drawing": "cube", "Product or enclosure design": "caliper", "Prototype and fit test": "vase",
  "Custom 3D print": "vase", "Design and print": "printer", "Bulk products or gifts": "bag", "Laser cutting or engraving": "gears",
  "Hardware and software": "chip", "Connected product": "globe", "Prototype to production": "anvil",
  "School or college workshop": "bulb", "Team training": "chat",
  "New project": "logo", "Improve something existing": "gears", "Explore an idea": "bulb",
};
const STAGE: Record<string, string> = { "Just an idea": "bulb", "Requirements ready": "checklist", "Existing system or prototype": "server", "Ready to start": "anvil" };
const BUDGET: Record<string, number> = { "Under ₹50,000": 1, "₹50,000 to ₹2 lakh": 2, "₹2 to ₹10 lakh": 3, "Over ₹10 lakh": 4 };

export interface ModuleSpec { id: string; label: string; shape: string }
export interface BriefAnswers { topic: string; topicLabel: string; projects: string[]; stage: string; budget: string; date: string; tools: string; goal: string }

/** The brief as modules: one for each thing the visitor has told us. */
export function modulesOf(b: BriefAnswers): ModuleSpec[] {
  const tools = b.tools.split(/,|;|\band\b/i).map((t) => t.trim()).filter(Boolean);
  const list: ModuleSpec[] = [{ id: "topic", label: b.topicLabel, shape: SERVICE[b.topic] ?? "logo" }];
  b.projects.forEach((p) => list.push({ id: `project:${p}`, label: p, shape: PROJECT[p] ?? "cube" }));
  if (b.stage) list.push({ id: "stage", label: b.stage, shape: STAGE[b.stage] ?? "bulb" });
  if (b.budget) list.push({ id: "budget", label: BUDGET[b.budget] ? b.budget : "Budget open", shape: `coins:${BUDGET[b.budget] ?? 1}` });
  if (b.date.trim()) list.push({ id: "date", label: b.date.trim(), shape: "calendar" });
  if (tools.length) list.push({ id: "tools", label: tools.join(", "), shape: `hub:${Math.min(6, tools.length)}` });
  if (b.goal.trim()) list.push({ id: "goal", label: "Your notes", shape: `doc:${Math.min(8, 1 + Math.floor(b.goal.trim().length / 30))}` });
  return list;
}

/* ---- shapes drawn as lines in space ---- */

type P3 = [number, number, number];
class Wire {
  segs: [P3, P3][] = [];
  /** solid faces, each with how brightly it is lit (more light, more dots) */
  faces: { a: P3; b: P3; c: P3; light: number }[] = [];
  /** share of the dots spent on faces rather than lines */
  solid = 0;
  line(...p: P3[]) { for (let i = 1; i < p.length; i++) this.segs.push([p[i - 1], p[i]]); return this; }
  rect(x0: number, y0: number, x1: number, y1: number, z = 0) { return this.line([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]); }
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    this.rect(x0, y0, x1, y1, z0).rect(x0, y0, x1, y1, z1);
    [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y]) => this.line([x, y, z0], [x, y, z1]));
    return this;
  }
  /** an ellipse about c, spanned by the two half-axes u and v */
  ring(c: P3, u: P3, v: P3, from = 0, to = Math.PI * 2) {
    const n = 36, at = (i: number): P3 => { const a = from + ((to - from) * i) / n; return [0, 1, 2].map((k) => c[k] + Math.cos(a) * u[k] + Math.sin(a) * v[k]) as P3; };
    for (let i = 0; i < n; i++) this.segs.push([at(i), at(i + 1)]);
    return this;
  }
  /** a five-pointed star cut like a gem: ridges run to a raised centre and the facets take turns catching the light */
  star(cx: number, cy: number, r: number, light: number) {
    const at = (i: number): P3 => { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.46 : r; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q, 0]; };
    const front: P3 = [cx, cy, r * 0.4], back: P3 = [cx, cy, -r * 0.4];
    for (let i = 0; i < 10; i++) {
      const a = at(i), b = at(i + 1);
      this.line(a, b);
      if (!light) continue;
      this.line(a, front);
      this.faces.push({ a, b, c: front, light: light * (i % 2 ? 1 : 0.28) }, { a, b, c: back, light: light * 0.15 });
    }
    return this;
  }
  points(n: number) {
    const onFaces = this.faces.length ? Math.round(n * this.solid) : 0, out = new Float32Array(n * 3);
    out.set(this.onLines(n - onFaces));
    if (onFaces) out.set(this.onFaces(onFaces), (n - onFaces) * 3);
    return out;
  }
  private onFaces(n: number) {
    const out = new Float32Array(n * 3), sums: number[] = [];
    let total = 0;
    for (const { a, b, c, light } of this.faces) {
      const u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]);
      total += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) * light;
      sums.push(total);
    }
    for (let i = 0; i < n; i++) {
      const pick = Math.random() * total, { a, b, c } = this.faces[Math.max(0, sums.findIndex((s) => s >= pick))];
      let u = Math.random(), v = Math.random();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      for (let k = 0; k < 3; k++) out[i * 3 + k] = a[k] + (b[k] - a[k]) * u + (c[k] - a[k]) * v;
    }
    return out;
  }
  private onLines(n: number) {
    const len = this.segs.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])), total = len.reduce((s, l) => s + l, 0);
    const out = new Float32Array(n * 3);
    let s = 0, end = len[0];
    for (let i = 0; i < n; i++) {
      const d = ((i + Math.random()) / n) * total;
      while (d > end && s < len.length - 1) end += len[++s];
      const f = 1 - (end - d) / (len[s] || 1), [a, b] = this.segs[s];
      for (let k = 0; k < 3; k++) out[i * 3 + k] = a[k] + (b[k] - a[k]) * f + (Math.random() - 0.5) * 0.025;
    }
    return out;
  }
}

const OWN: Record<string, (w: Wire, n: number) => void> = {
  // one big star over a row of five; `n` of the five are solid, the rest are outlines
  rating(w, n) {
    w.solid = 0.66;
    w.star(0, 0.55, 1.75, 1);
    for (let i = 0; i < 5; i++) { const x = i - 2; w.star(x * 0.82, -1.62 + x * x * 0.07, 0.33, i < n ? 2.6 : 0); }
  },
  phone(w) {
    w.box(-0.75, -1.5, -0.1, 0.75, 1.5, 0.1).rect(-0.62, -1.3, 0.62, 1.3, 0.12);
    w.line([-0.2, 1.4, 0.12], [0.2, 1.4, 0.12]).rect(-0.5, 0.35, 0.5, 1.1, 0.14);
    w.line([-0.5, 0.1, 0.14], [0.35, 0.1, 0.14]).line([-0.5, -0.1, 0.14], [0.05, -0.1, 0.14]);
    w.rect(-0.5, -0.65, -0.06, -0.3, 0.14).rect(0.06, -0.65, 0.5, -0.3, 0.14).rect(-0.5, -1.12, 0.5, -0.86, 0.2);
  },
  board(w) {
    w.rect(-2.1, -1.3, 2.1, 1.3).line([-2.1, 0.95, 0], [2.1, 0.95, 0]).line([-0.7, -1.3, 0], [-0.7, 0.95, 0]).line([0.7, -1.3, 0], [0.7, 0.95, 0]);
    [3, 2, 1].forEach((rows, c) => { for (let r = 0; r < rows; r++) { const x = -1.95 + c * 1.4, y = 0.28 - r * 0.62; w.rect(x, y, x + 1.1, y + 0.45, 0.12).line([x + 0.15, y + 0.23, 0.12], [x + 0.7, y + 0.23, 0.12]); } });
  },
  doc(w, lines) {
    w.line([-1.05, -1.4, 0], [1.05, -1.4, 0], [1.05, 0.95, 0], [0.6, 1.4, 0], [-1.05, 1.4, 0], [-1.05, -1.4, 0]).line([0.6, 1.4, 0], [0.6, 0.95, 0], [1.05, 0.95, 0]);
    w.line([-1.05, -1.4, -0.16], [1.05, -1.4, -0.16], [1.05, 0.95, -0.16]);
    for (let i = 0; i < lines; i++) { const y = 0.72 - i * 0.26; w.line([-0.8, y, 0.05], [i === lines - 1 ? 0.15 : 0.75 - (i % 3) * 0.14, y, 0.05]); }
  },
  eye(w) {
    w.ring([0, -0.9, 0], [1.9, 0, 0], [0, 1.9, 0], 0.5, Math.PI - 0.5).ring([0, 0.9, 0], [1.9, 0, 0], [0, -1.9, 0], 0.5, Math.PI - 0.5);
    [0.72, 0.36, 0.3].forEach((r) => w.ring([0, 0, 0.15], [r, 0, 0], [0, r, 0]));
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; w.line([Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.15], [Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0.1]); }
    ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).forEach(([x, y]) => w.line([x * 2.1, y * 0.85, 0], [x * 2.1, y * 1.3, 0], [x * 1.65, y * 1.3, 0]));
  },
  house(w) {
    w.box(-1.1, -1.3, -0.8, 1.1, 0.2, 0.8);
    w.line([-1.3, 0.1, 0.8], [0, 1.2, 0.8], [1.3, 0.1, 0.8]).line([-1.3, 0.1, -0.8], [0, 1.2, -0.8], [1.3, 0.1, -0.8]).line([0, 1.2, 0.8], [0, 1.2, -0.8]).line([-1.3, 0.1, 0.8], [-1.3, 0.1, -0.8]).line([1.3, 0.1, 0.8], [1.3, 0.1, -0.8]);
    w.rect(-0.25, -1.3, 0.25, -0.45, 0.82);
    [0.18, 0.36, 0.54].forEach((r) => w.ring([0, 0.05, 0.82], [r, 0, 0], [0, r, 0], 0.6, Math.PI - 0.6));
  },
  server(w) {
    for (let i = 0; i < 3; i++) {
      const y = -1.35 + i * 0.95;
      w.box(-1.3, y, -0.6, 1.3, y + 0.75, 0.6).ring([-0.95, y + 0.37, 0.62], [0.12, 0, 0], [0, 0.12, 0]);
      for (let k = 0; k < 5; k++) w.line([0.05 + k * 0.22, y + 0.2, 0.62], [0.05 + k * 0.22, y + 0.55, 0.62]);
    }
  },
  coins(w, piles) {
    for (let p = 0; p < piles; p++) {
      const x = (p - (piles - 1) / 2) * 1.05;
      for (let i = 0; i <= 3 + p * 2; i++) w.ring([x, i * 0.2, 0], [0.45, 0, 0], [0, 0, 0.45]);
      w.ring([x, (3 + p * 2) * 0.2, 0], [0.26, 0, 0], [0, 0, 0.26]);
    }
  },
  calendar(w) {
    w.box(-1.3, -1.2, -0.12, 1.3, 1.1, 0.12).line([-1.3, 0.6, 0.13], [1.3, 0.6, 0.13]);
    [-0.7, 0.7].forEach((x) => w.ring([x, 1.1, 0], [0, 0.2, 0], [0, 0, 0.2]));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const x = -1.08 + c * 0.45, y = 0.12 - r * 0.45; w.rect(x, y, x + 0.3, y + 0.3, 0.14); }
    w.ring([0.42, -0.18, 0.18], [0.32, 0, 0], [0, 0.32, 0]).ring([0.42, -0.18, 0.18], [0.36, 0, 0], [0, 0.36, 0]);
  },
  hub(w, n) {
    w.box(-0.4, -0.4, -0.4, 0.4, 0.4, 0.4);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (n === 1 ? 0 : Math.PI / n), x = Math.cos(a) * 1.7, y = Math.sin(a) * 1.15;
      w.box(x - 0.28, y - 0.28, -0.28, x + 0.28, y + 0.28, 0.28).line([x * 0.3, y * 0.35, 0], [x * 0.8, y * 0.75, 0]);
    }
  },
};

export interface Cloud { pts: Float32Array; w: number; h: number }
const POINTS = 12000, WIDEST = 1.7;
const cache = new Map<string, Promise<Cloud>>();

/** A shape centred on the origin, one unit tall (or as wide as WIDEST allows). */
export function cloudOf(shape: string): Promise<Cloud> {
  let made = cache.get(shape);
  if (!made) {
    made = (async () => {
      const [name, count] = shape.split(":");
      let raw: Float32Array;
      if (OWN[name]) { const w = new Wire(); OWN[name](w, Number(count ?? 1)); raw = w.points(POINTS); } else raw = await buildShape(isShape(name) ? name : "cube", POINTS);
      const n = Math.floor(raw.length / 3), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (let i = 0; i < n * 3; i++) { lo[i % 3] = Math.min(lo[i % 3], raw[i]); hi[i % 3] = Math.max(hi[i % 3], raw[i]); }
      const w = hi[0] - lo[0] || 1, h = hi[1] - lo[1] || 1, s = Math.min(1 / h, WIDEST / w), pts = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) pts[i] = (raw[i] - (lo[i % 3] + hi[i % 3]) / 2) * s;
      return { pts, w: w * s, h: h * s };
    })();
    made.catch(() => cache.delete(shape));
    cache.set(shape, made);
  }
  return made;
}
