import * as THREE from "three";
import { phase, ramp, type Pen, type Piece } from "./bench";

/* The floors of the tower. A floor is a 168 × 168 block: its front face shows the answer, its right face says how that
   answer relates to the rest, and its roof carries a small moving scene until the next floor lands on it. All floors
   read the same live brief, so one answer changes how the others look. Labels match src/lib/enquiries.ts. */

export interface Brief { projects: string[]; stage: string; budget: string; date: string; tools: string[]; goal: string }
type Build = (k: Piece, brief: Brief) => void;

export const S = 168;
export const TALL = 76, LOW = 38;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/* ---- the products, each a running screen of 174 × 112 ---- */

type Screen = (g: Pen, t: number) => void;

const oldSystem: Screen = (g) => {
  g.rect(g.p.bg, 0, 0, 174, 112, 0);
  for (let i = 0; i < 7; i++) {
    for (let c = 0; c < 4; c++) { g.c.strokeStyle = g.p.mid; g.c.lineWidth = 0.9; g.c.strokeRect(8 + c * 40, 8 + i * 14, 38, 12); }
    g.rect(g.p.mid, 12, 12.5 + i * 14, 14 + (i % 3) * 7, 3, 0);
  }
};

const storeScreen: Screen = (g, t) => {
  const { ink, mid, dim, hot, bg } = g.p, f = phase(t, 6);
  const y = -46 * (ramp(f, 0.12, 0.3) - ramp(f, 0.86, 1));
  g.rect(ink, 10, 24 + y, 78, 7); g.rect(mid, 10, 35 + y, 58, 4); g.rect(hot, 10, 45 + y, 30, 9, 4.5); g.rect(dim, 102, 20 + y, 62, 38, 4);
  for (let i = 0; i < 6; i++) {
    const cx = 10 + (i % 3) * 53, cy = 66 + Math.floor(i / 3) * 50 + y;
    g.rect(dim, cx, cy, 47, 44, 4); g.rect(mid, cx + 4, cy + 4, 39, 21, 3); g.rect(ink, cx + 4, cy + 29, 21, 3); g.rect(i === 1 ? hot : mid, cx + 4, cy + 35, 18, 6, 3);
  }
  g.rect(bg, 0, 0, 174, 14, 0); g.rect(dim, 0, 0, 174, 14, 0);
  [6, 12, 18].forEach((x) => g.dot(mid, x, 7, 1.8));
  g.rect(dim, 30, 4, 90, 6, 3); g.rect(ink, 154, 4, 9, 7);
  if (f > 0.54) g.dot(hot, 164, 4.5, 3 + 3 * (1 - ramp(f, 0.54, 0.62)));
};

const jobAt = (t: number) => { const f = phase(t, 6); return ramp(f, 0.16, 0.32) + ramp(f, 0.46, 0.62); };
const toolScreen: Screen = (g, t) => {
  const { ink, mid, dim, hot, onhot } = g.p, f = phase(t, 6);
  for (let c = 0; c < 3; c++) {
    g.rect(dim, 6 + c * 55, 8, 51, 98, 4); g.rect(ink, 11 + c * 55, 14, 22, 3.5);
    for (let i = 0; i < 3 - c; i++) { g.rect(mid, 10 + c * 55, 46 + i * 20, 43, 16, 3); g.rect(ink, 14 + c * 55, 51 + i * 20, 20 + ((c + i) % 3) * 6, 2.5); }
  }
  g.c.globalAlpha = ramp(f, 0, 0.05) - ramp(f, 0.94, 1);
  const x = 10 + jobAt(t) * 55;
  g.rect(hot, x, 23, 43, 19, 3); g.rect(onhot, x + 4, 28, 24, 2.5); g.rect(onhot, x + 4, 34, 15, 2.5);
  g.c.globalAlpha = 1;
};

const HEIGHTS = [18, 30, 23, 38, 32, 46];
const grown = (t: number, i: number) => { const f = phase(t, 5.5); return ramp(f, i * 0.035, 0.18 + i * 0.035) - ramp(f, 0.9, 1); };
const erpScreen: Screen = (g, t) => {
  const { ink, mid, dim, hot } = g.p, f = phase(t, 5.5);
  g.rect(dim, 0, 0, 24, 112, 0); [12, 26, 40, 54].forEach((y, i) => g.rect(i === 1 ? hot : mid, 7, y, 10, 6));
  HEIGHTS.forEach((h, i) => g.rect(i === 5 ? hot : mid, 34 + i * 12, 60 - h * grown(t, i), 8, h * grown(t, i)));
  for (let i = 0; i < 3; i++) { g.rect(dim, 32, 70 + i * 13, 70, 10); g.rect(ink, 36, 73.5 + i * 13, 24, 3); g.rect(mid, 82, 73.5 + i * 13, 15, 3); }
  g.rect(dim, 112, 10, 54, 94, 4); g.text(ink, "Invoice", 118, 25, 11, "left", 600);
  [36, 45, 54].forEach((y) => { g.rect(mid, 118, y, 24, 3); g.rect(ink, 150, y, 10, 3); });
  const s = ramp(f, 0.48, 0.55);
  if (s > 0) {
    g.c.save(); g.c.globalAlpha = s * (1 - ramp(f, 0.92, 1)); g.c.translate(139, 82); g.c.rotate(-0.12); g.c.scale(2 - s, 2 - s);
    g.c.strokeStyle = hot; g.c.lineWidth = 2; g.c.strokeRect(-22, -9, 44, 18); g.text(hot, "PAID", 0, 4.5, 13, "center", 700); g.c.restore();
  }
};

const appScreen: Screen = (g, t) => {
  const { ink, mid, dim, hot, onhot } = g.p, f = phase(t, 4);
  g.rect(dim, 8, 8, 48, 96, 8); g.rect(ink, 15, 18, 24, 5); g.rect(mid, 15, 30, 34, 26, 3); g.rect(mid, 15, 62, 34, 4); g.rect(mid, 15, 70, 22, 4);
  const press = ramp(f, 0.2, 0.25) - ramp(f, 0.25, 0.32);
  g.rect(hot, 15 + press * 2, 84 + press, 34 - press * 4, 13 - press * 2, 6);
  g.rect(ink, 68, 14, 46, 6); g.rect(dim, 68, 30, 98, 40, 4);
  g.stroke(hot, [[74, 60], [90, 52], [106, 56], [124, 42], [140, 47], [160, 36]]);
  [0, 1].forEach((i) => { g.rect(dim, 68 + i * 51, 78, 47, 26, 4); g.rect(ink, 74 + i * 51, 88, 24, 5); });
  const x = 180 - 66 * (ramp(f, 0.46, 0.58) - ramp(f, 0.9, 1));
  g.rect(hot, x, 6, 56, 18, 4); g.rect(onhot, x + 6, 11, 32, 3); g.rect(onhot, x + 6, 17, 20, 2.5);
};

const swept = (t: number) => { const f = phase(t, 6); return ramp(f, 0.12, 0.5) - ramp(f, 0.88, 1); };
/** `next` wiping across `before`, with a hot edge */
const sweep = (g: Pen, t: number, before: () => void, next: () => void) => {
  before();
  const x = 174 * swept(t);
  g.c.save(); g.c.beginPath(); g.c.rect(0, 0, x, 112); g.c.clip();
  g.rect(g.p.bg, 0, 0, 174, 112, 0); next(); g.c.restore();
  g.rect(g.p.hot, x - 1.5, 0, 3, 112, 0);
};
const newSystem: Screen = (g) => {
  const { ink, mid, dim, hot } = g.p;
  g.rect(ink, 10, 12, 60, 7); g.rect(mid, 10, 24, 40, 3.5); g.rect(hot, 132, 12, 32, 11, 5.5);
  [0, 1, 2].forEach((i) => { g.rect(dim, 10 + i * 53, 38, 48, 28, 4); g.rect(i ? ink : hot, 16 + i * 53, 46, 22, 5); g.rect(mid, 16 + i * 53, 55, 30, 3); });
  g.rect(dim, 10, 73, 154, 30, 4); g.stroke(hot, [[18, 95], [44, 87], [70, 90], [98, 81], [126, 84], [156, 78]]);
};
const openScreen: Screen = (g, t) => {
  const spots = [[12, 12], [92, 12], [92, 60], [12, 60]], s = t / 1.5, n = Math.floor(s), e = ramp(s - n, 0.35, 1);
  for (let i = 0; i < 4; i++) {
    const a = spots[(i + n) % 4], b = spots[(i + n + 1) % 4];
    g.rect(i ? (i % 2 ? g.p.mid : g.p.dim) : g.p.hot, lerp(a[0], b[0], e), lerp(a[1], b[1], e), 70, 40, 4);
  }
};

type Product = { name: string; noun: string; parts: string[]; screen: Screen; roof: Build };

const storeRoof: Build = (k) => {
  const items = [0, 1, 2].map((i) => { k.box(18 + i * 50, 68, 0, 32, 32, 5); return k.box(25 + i * 50, 75, 5, 18, 18, 18, i === 1 ? "hot" : "paper"); });
  k.onUpdate.push((t) => items.forEach((m, i) => {
    const f = phase(t, 6);
    m.rotation.y = t * 0.8 + i; m.position.y = 5 + (i === 1 ? 16 * (ramp(f, 0.5, 0.6) - ramp(f, 0.72, 0.84)) : 0);
  }));
};
const toolRoof: Build = (k) => {
  [0, 1, 2].forEach((i) => k.box(12 + i * 52, 64, 0, 40, 40, 6));
  const card = k.box(18, 74, 6, 28, 20, 14, "hot");
  k.onUpdate.push((t) => {
    const a = jobAt(t), f = phase(t, 6);
    card.position.x = 32 + a * 52; card.position.y = 6 + Math.sin((a % 1) * Math.PI) * 24;
    card.scale.setScalar(Math.max(0.001, ramp(f, 0, 0.06) - ramp(f, 0.93, 1)));
  });
};
const erpRoof: Build = (k) => {
  const bars = HEIGHTS.map((h, i) => k.box(14 + i * 24, 74, 0, 18, 18, h * 1.1, i === 5 ? "hot" : "steel"));
  k.onUpdate.push((t) => bars.forEach((m, i) => { m.scale.y = Math.max(0.06, grown(t, i)); }));
};
const appRoof: Build = (k) => {
  k.box(24, 82, 0, 30, 5, 54); k.panel("front", 27, 87, 51, 24, 48, (g) => { g.rect(g.p.bg, 0, 0, 24, 48, 0); g.rect(g.p.ink, 4, 6, 12, 3); g.rect(g.p.dim, 4, 13, 16, 16, 2); g.rect(g.p.hot, 4, 36, 16, 7, 3.5); });
  k.box(84, 72, 0, 66, 5, 46); k.panel("front", 87, 77, 43, 60, 40, (g) => { g.rect(g.p.bg, 0, 0, 60, 40, 0); g.rect(g.p.ink, 5, 6, 22, 3); g.rect(g.p.dim, 5, 14, 50, 21, 2); g.stroke(g.p.hot, [[9, 30], [20, 23], [32, 26], [50, 18]]); });
  const msg = k.box(0, 0, 0, 10, 10, 10, "hot");
  k.onUpdate.push((t) => {
    const go = ramp(phase(t, 4), 0.25, 0.48);
    msg.position.set(lerp(39, 117, go), lerp(14, 30, go) + Math.sin(go * Math.PI) * 24, 96);
    msg.rotation.set(go * 5, go * 4, 0); msg.scale.setScalar(Math.max(0.001, Math.sin(go * Math.PI)));
  });
};
const improveRoof: Build = (k) => {
  const crates = [0, 1, 2, 3].map((i) => k.box(16 + i * 36, 68, 0, 28, 32, 34));
  const bar = k.box(0, 60, 0, 4, 48, 46, "hot");
  k.onUpdate.push((t) => {
    const x = 8 + 152 * swept(t);
    bar.position.x = x;
    crates.forEach((m, i) => { m.scale.y = lerp(0.25, 1, ramp(x, 10 + i * 36, 50 + i * 36)); });
  });
};
const openRoof: Build = (k) => {
  const cubes = [0, 1, 2, 3].map((i) => k.box(18 + i * 36, 72, 0, 24, 24, 24, i ? "steel" : "hot"));
  k.onUpdate.push((t) => cubes.forEach((m, i) => { m.position.y = 2 + 7 * (1 + Math.sin(t * 2 - i * 0.8)); m.rotation.y = Math.sin(t * 0.9 - i * 0.8) * 0.8; }));
};

const PRODUCTS: Record<string, Product> = {
  "Website or online store": { name: "Website", noun: "website", parts: ["Pages", "Catalogue", "Payments", "Search"], screen: storeScreen, roof: storeRoof },
  "Internal business tool": { name: "Business tool", noun: "tool", parts: ["Tasks", "Roles", "Approvals", "Reports"], screen: toolScreen, roof: toolRoof },
  "ERP, CRM or billing": { name: "ERP", noun: "ERP", parts: ["Billing", "Stock", "Customers", "Reports"], screen: erpScreen, roof: erpRoof },
  "Mobile or web app": { name: "App", noun: "app", parts: ["Login", "Screens", "Alerts", "Sync"], screen: appScreen, roof: appRoof },
  "Improve an existing system": { name: "Upgrade", noun: "upgrade", parts: ["Review", "Redesign", "Migrate", "Speed"], screen: (g, t) => sweep(g, t, () => oldSystem(g, t), () => newSystem(g, t)), roof: improveRoof },
};
const OPEN: Product = { name: "Your idea", noun: "project", parts: ["Discuss", "Design", "Build", "Support"], screen: openScreen, roof: openRoof };
const productOf = (label: string) => PRODUCTS[label] ?? OPEN;

/** "website", "website and app", or "project" once there are more */
const noun = (b: Brief) => { const n = b.projects.map((p) => productOf(p).noun); return n.length === 1 || n.length === 2 ? n.join(" and ") : "project"; };

/* The stage decides how every product is drawn: an outline, an outline being filled in, the old system giving way, or finished. */
const drawProduct = (g: Pen, t: number, p: Product, stage: string) => {
  const sketch = () => { g.wire = true; p.screen(g, t); g.wire = false; }, real = () => p.screen(g, t);
  if (stage === "Just an idea") sketch();
  else if (stage === "Requirements ready") sweep(g, t, sketch, real);
  else if (stage === "Existing system or prototype") sweep(g, t, () => oldSystem(g, t), real);
  else real();
};
const STATUS: Record<string, string> = { "Just an idea": "Sketching", "Requirements ready": "Planned", "Existing system or prototype": "Upgrading", "Ready to start": "Building" };

/* ---- shared face layout ---- */

const fit = (g: Pen, color: string, s: string, x: number, y: number, size: number, max: number, weight = 600) => {
  g.c.font = `${weight} ${size}px ${g.font}`;
  g.text(color, s, x, y, Math.min(size, (size * max) / Math.max(1, g.c.measureText(s).width)), "left", weight);
};
const faces = (k: Piece, h: number, front: (g: Pen, t: number) => void, right: (g: Pen, t: number) => void) => {
  k.box(0, 0, 0, S, S, h);
  const back = (g: Pen) => g.rect(g.p.bg, 0, 0, g.w, g.h, 0);
  k.panel("front", 4, S, h - 4, S - 8, h - 8, (g, t) => { back(g); front(g, t); }, true);
  k.panel("right", S, S - 4, h - 4, S - 8, h - 8, (g, t) => { back(g); right(g, t); }, true);
};
const relation = (g: Pen, small: string, big: string) => { g.text(g.p.mid, small, 9, 12, 8.5); fit(g, g.p.ink, big, 9, 25, 12, 142); };

/* ---- floors ---- */

export const productFloor = (label: string): Build => (k, b) => {
  const p = productOf(label);
  faces(k, TALL, (g, t) => {
    g.c.save(); g.c.translate(4, 4); g.c.scale(0.536, 0.536); g.c.beginPath(); g.c.rect(0, 0, 174, 112); g.c.clip();
    drawProduct(g, t, p, b.stage);
    g.c.restore();
    g.c.strokeStyle = g.p.mid; g.c.lineWidth = 0.7; g.c.strokeRect(4, 4, 93.3, 60);
    fit(g, g.p.ink, p.name, 104, 24, 15, 52);
    if (b.stage) { g.dot(g.p.hot, 107, 37, 1.8 + Math.sin(t * 4) * 0.6); fit(g, g.p.ink, STATUS[b.stage] ?? "", 112, 40, 9, 44, 500); }
  }, (g, t) => {
    // its parts, ticked off as far as the stage allows
    const f = phase(t, 6);
    p.parts.forEach((part, i) => {
      const x = 9 + (i % 2) * 76, y = 23 + Math.floor(i / 2) * 27;
      const on = b.stage === "Ready to start" ? 1 : !b.stage || b.stage === "Just an idea" ? 0 : ramp(f, 0.1 + i * 0.1, 0.18 + i * 0.1) - ramp(f, 0.9, 1);
      g.c.strokeStyle = g.p.mid; g.c.lineWidth = 1; g.c.strokeRect(x, y - 7.5, 9, 9);
      if (on > 0.01) g.rect(g.p.hot, x + 4.5 - 4.5 * on, y - 3 - 4.5 * on, 9 * on, 9 * on, 1);
      fit(g, g.p.ink, part, x + 14, y, 11, 56, 500);
    });
  });
  k.roof(); p.roof(k, b);
};

const STAGE_ORDER = ["Just an idea", "Requirements ready", "Existing system or prototype", "Ready to start"];
const PAPER_INK = "#3a362f";

const stageRoofs: Record<string, Build> = {
  // the pencil sketches whatever product is in the brief
  "Just an idea": (k, b) => {
    const at = (t: number) => ramp(phase(t, 7), 0.04, 0.8);
    k.box(12, 36, 0, 144, 96, 3, "paper");
    k.panel("top", 15, 39, 3, 138, 90, (g, t) => {
      g.rect("#f0ece4", 0, 0, 138, 90, 0);
      const p = Object.create(g.p, { ink: { value: PAPER_INK }, bg: { value: "#f0ece4" }, mid: { value: PAPER_INK } }) as Pen["p"];
      const pen = Object.assign(Object.create(g) as Pen, { p, wire: true });
      g.c.save(); g.c.beginPath(); g.c.rect(0, 0, 138 * at(t), 90); g.c.clip(); g.c.translate(4, 4); g.c.scale(0.74, 0.74);
      productOf(b.projects[b.projects.length - 1]).screen(pen, 3.2); g.c.restore();
    }, true);
    const pencil = new THREE.Group();
    pencil.add(k.mesh(new THREE.ConeGeometry(4, 10, 6).rotateX(Math.PI).translate(0, 5, 0), "paper"), k.mesh(new THREE.CylinderGeometry(4, 4, 42, 6).translate(0, 31, 0), "hot"));
    pencil.rotation.set(0.35, 0, -0.5); k.cap.add(pencil);
    k.onUpdate.push((t) => { const f = phase(t, 7); pencil.position.set(15 + 138 * at(t), 4 + 14 * (ramp(f, 0.8, 0.86) - ramp(f, 0.97, 1)), 84 + Math.sin(t * 7) * 34); });
  },
  // the checklist is made of the chosen products' own parts
  "Requirements ready": (k, b) => {
    k.box(18, 28, 0, 132, 112, 4, "paper"); k.box(66, 24, 4, 36, 9, 5);
    k.panel("top", 21, 34, 4, 126, 103, (g, t) => {
      g.rect("#f0ece4", 0, 0, 126, 103, 0);
      const parts = (b.projects.length ? b.projects : [""]).flatMap((p) => productOf(p).parts.slice(0, b.projects.length > 1 ? 2 : 4)).slice(0, 4), f = phase(t, 6);
      parts.forEach((part, i) => {
        const y = 14 + i * 22;
        g.c.strokeStyle = PAPER_INK; g.c.lineWidth = 1.6; g.c.strokeRect(12, y, 13, 13);
        g.text(PAPER_INK, part, 34, y + 11.5, 14, "left", 600);
        const d = ramp(f, 0.1 + i * 0.1, 0.18 + i * 0.1);
        if (d > 0 && f < 0.95) g.stroke("#f0501a", [[14, y + 6], [18, y + 11], [29, y - 4]], d, 3.4);
      });
    }, true);
  },
  "Existing system or prototype": (k) => {
    k.box(52, 56, 0, 64, 56, 54);
    k.panel("front", 56, 112, 50, 56, 46, (g, t) => {
      g.rect(g.p.bg, 0, 0, 56, 46, 0);
      for (let i = 0; i < 3; i++) { g.rect(g.p.dim, 3, 3 + i * 14, 50, 12, 2); g.rect(g.p.mid, 18, 7.5 + i * 14, 28, 3); g.dot(phase(t, 1.3, i * 0.37) < 0.5 ? g.p.hot : g.p.mid, 10, 9 + i * 14, 2.6); }
    }, true);
  },
  "Ready to start": (k) => {
    const layers = [0, 1, 2, 3].map((i) => k.box(56, 56, i * 12, 56, 56, 12, i === 3 ? "hot" : "steel"));
    k.onUpdate.push((t) => {
      const f = phase(t, 5);
      layers.forEach((m, i) => {
        const a = ramp(f, 0.04 + i * 0.12, 0.15 + i * 0.12);
        m.position.y = i * 12 + (1 - a) * 26; m.scale.setScalar(Math.max(0.001, a * (1 - ramp(f, 0.92, 1)))); m.rotation.y = (1 - a) * 1.2;
      });
    });
  },
};

export const stageFloor = (stage: string): Build => (k, b) => {
  const at = Math.max(0, STAGE_ORDER.indexOf(stage));
  faces(k, LOW, (g, t) => {
    fit(g, g.p.ink, stage, 9, 14, 12, 142);
    for (let i = 0; i < 4; i++) { g.rect(i <= at ? g.p.hot : g.p.dim, 9 + i * 36, 20, 33, 4, 2); }
    g.c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4); g.dot(g.p.ink, 9 + at * 36 + 30, 22, 2.4); g.c.globalAlpha = 1;
  }, (g) => relation(g, "Where you are with", `your ${noun(b)}`));
  k.roof(); stageRoofs[stage]?.(k, b);
};

export const LEVELS: Record<string, number> = { "Under ₹50,000": 1, "₹50,000 to ₹2 lakh": 2, "₹2 to ₹10 lakh": 3, "Over ₹10 lakh": 4 };
export const budgetFloor: Build = (k, b) => {
  const level = () => LEVELS[b.budget] ?? 0;
  faces(k, LOW, (g) => {
    fit(g, g.p.ink, level() ? b.budget : "Budget still open", 9, 14, 12, 142);
    for (let i = 0; i < 4; i++) g.rect(i < level() ? g.p.hot : g.p.dim, 9 + i * 36, 20, 33, 4, 2);
  }, (g) => relation(g, level() ? "Set aside for" : "We’ll help you size", `your ${noun(b)}`));
  k.roof();
  // the pile grows when the range goes up
  const slabs = [0, 1, 2, 3].map((i) => k.box(58, 58, i * 13, 52, 52, 11, i % 2 ? "hot" : "steel")), size = [0, 0, 0, 0];
  const query = k.box(68, 68, 0, 32, 32, 32, "paper");
  k.onUpdate.push((t) => {
    slabs.forEach((m, i) => { size[i] += ((i < level() ? 1 : 0) - size[i]) * 0.12; m.scale.setScalar(Math.max(0.001, size[i])); m.position.y = i * 13 + (1 - size[i]) * 30; });
    query.visible = !level(); query.position.y = 6 + Math.sin(t * 2) * 4; query.rotation.y = t * 0.7;
  });
};

export const toolsFloor: Build = (k, b) => {
  faces(k, LOW, (g, t) => {
    const n = b.tools.length || 1, w = (S - 20) / n;
    b.tools.forEach((tool, i) => {
      const lit = phase(t, 1.8, -i / n) < 0.3;
      g.rect(g.p.dim, 6 + i * w, 5, w - 4, 20, 4);
      g.dot(lit ? g.p.hot : g.p.mid, 13 + i * w, 15, 2.4);
      fit(g, g.p.ink, clip(tool, 16), 19 + i * w, 18.5, 11, w - 21);
    });
  }, (g) => relation(g, "Already in use, connects to", `your ${noun(b)}`));
  k.roof();
  k.box(24, 74, 0, 120, 20, 5);
  const plugs = [0, 1, 2].map((i) => k.box(30 + i * 42, 72, 5, 24, 24, 24, i === 1 ? "hot" : "steel"));
  k.onUpdate.push((t) => plugs.forEach((m, i) => { m.visible = i < b.tools.length; m.position.y = 5 + 20 * Math.pow(Math.max(0, Math.sin(t * 1.7 - i * 0.9)), 3); }));
};

function wrap(text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/).map((w) => clip(w, width))) {
    if (line && line.length + word.length + 1 > width) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word;
  }
  return line ? [...lines, line] : lines;
}

export const dateFloor: Build = (k, b) => {
  faces(k, LOW, (g, t) => {
    fit(g, g.p.ink, clip(b.date, 34), 9, 14, 12, 142);
    g.rect(g.p.dim, 9, 20.5, 142, 3, 1.5);
    const x = 142 * ramp(phase(t, 4), 0, 0.8);
    g.rect(g.p.hot, 9, 20.5, x, 3, 1.5); g.dot(g.p.hot, 9 + x, 22, 3);
  }, (g) => relation(g, "When you’d like", `your ${noun(b)}`));
  k.roof();
  k.box(48, 78, 0, 72, 10, 56, "paper");
  k.panel("front", 50, 88, 54, 68, 52, (g) => {
    g.rect("#f0ece4", 0, 0, 68, 52, 0); g.rect(g.p.hot, 0, 0, 68, 12, 0);
    wrap(b.date, 11).slice(0, 3).forEach((l, i) => g.text(PAPER_INK, l, 34, 25 + i * 11.5, 10.5, "center", 600));
  });
};

export const notesFloor: Build = (k, b) => {
  const write = (g: Pen, t: number, chars: number, rows: number, x: number, y: number, size: number, step: number) => {
    const lines = wrap(b.goal, chars).slice(-rows);
    lines.forEach((l, i) => g.text(g.p.ink, l, x, y + i * step, size));
    if (lines.length && phase(t, 1) < 0.5) g.rect(g.p.hot, x + 2 + g.c.measureText(lines[lines.length - 1]).width, y - size * 0.8 + (lines.length - 1) * step, 1.6, size, 0);
  };
  faces(k, LOW, (g, t) => write(g, t, 27, 2, 9, 13, 10, 12), (g) => relation(g, "In your words, for", `your ${noun(b)}`));
  k.roof();
  k.box(24, 78, 0, 120, 8, 60);
  k.panel("front", 27, 86, 57, 114, 54, (g, t) => { g.rect(g.p.bg, 0, 0, 114, 54, 0); write(g, t, 20, 4, 7, 14, 10, 11.5); }, true);
};
