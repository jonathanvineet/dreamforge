import * as THREE from "three";
import { clamp01, phase, ramp, type Draw, type Pen, type Piece } from "./bench";

/* What each answer puts on the plate. Labels match ENQUIRY_PROJECTS.software, ENQUIRY_STAGES and ENQUIRY_BUDGETS. */

type Build = (k: Piece) => void;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/* ---- project type: the product on its screen (174 × 112), with something real happening in front of it ---- */

const screen = (k: Piece, draw: Draw) => {
  k.box(40, 14, 0, 186, 10, 124);
  k.panel("front", 46, 24, 118, 174, 112, (g, t) => { g.rect(g.p.bg, 0, 0, 174, 112, 0); draw(g, t); }, true);
};

const store: Build = (k) => {
  screen(k, (g, t) => {
    const { ink, mid, dim, hot } = g.p, f = phase(t, 6);
    const y = -46 * (ramp(f, 0.12, 0.3) - ramp(f, 0.86, 1));
    g.rect(ink, 10, 24 + y, 78, 7); g.rect(mid, 10, 35 + y, 58, 4); g.rect(hot, 10, 45 + y, 30, 9, 4.5); g.rect(dim, 102, 20 + y, 62, 38, 4);
    for (let i = 0; i < 6; i++) {
      const cx = 10 + (i % 3) * 53, cy = 66 + Math.floor(i / 3) * 50 + y;
      g.rect(dim, cx, cy, 47, 44, 4); g.rect(mid, cx + 4, cy + 4, 39, 21, 3); g.rect(ink, cx + 4, cy + 29, 21, 3); g.rect(i === 1 ? hot : mid, cx + 4, cy + 35, 18, 6, 3);
    }
    g.rect(g.p.bg, 0, 0, 174, 14, 0); g.rect(dim, 0, 0, 174, 14, 0);
    [6, 12, 18].forEach((x) => g.dot(mid, x, 7, 1.8));
    g.rect(dim, 30, 4, 90, 6, 3); g.rect(ink, 154, 4, 9, 7);
    if (f > 0.54) g.dot(hot, 164, 4.5, 3 + 3 * (1 - ramp(f, 0.54, 0.62)));
    const go = ramp(f, 0.3, 0.48) - ramp(f, 0.8, 1), px = lerp(142, 78, go), py = lerp(92, 60, go);
    g.c.fillStyle = ink; g.c.beginPath();
    [[0, 0], [0, 11], [3, 8.4], [5.2, 12.8], [7.2, 11.8], [5, 7.6], [9, 7.2]].forEach(([x, q]) => g.c.lineTo(px + x, py + q));
    g.c.fill();
  });
  // three products on their stands; the middle one is the one being bought
  const items = [0, 1, 2].map((i) => { k.box(78 + i * 46, 36, 0, 28, 28, 5); return k.box(84 + i * 46, 42, 5, 16, 16, 16, i === 1 ? "hot" : "paper", true); });
  k.onUpdate.push((t) => items.forEach((m, i) => {
    m.rotation.y = t * 0.8 + i;
    const f = phase(t, 6);
    m.position.y = 5 + (i === 1 ? 14 * (ramp(f, 0.5, 0.6) - ramp(f, 0.72, 0.84)) : 0);
  }));
};

const internalTool: Build = (k) => {
  const at = (t: number) => { const f = phase(t, 6); return ramp(f, 0.16, 0.32) + ramp(f, 0.46, 0.62); };
  screen(k, (g, t) => {
    const { ink, mid, dim, hot, onhot } = g.p, f = phase(t, 6);
    for (let c = 0; c < 3; c++) {
      g.rect(dim, 6 + c * 55, 8, 51, 98, 4); g.rect(ink, 11 + c * 55, 14, 22, 3.5);
      for (let i = 0; i < 3 - c; i++) { g.rect(mid, 10 + c * 55, 46 + i * 20, 43, 16, 3); g.rect(ink, 14 + c * 55, 51 + i * 20, 20 + ((c + i) % 3) * 6, 2.5); }
    }
    g.c.globalAlpha = ramp(f, 0, 0.05) - ramp(f, 0.94, 1);
    const x = 10 + at(t) * 55;
    g.rect(hot, x, 23, 43, 19, 3); g.rect(onhot, x + 4, 28, 24, 2.5); g.rect(onhot, x + 4, 34, 15, 2.5);
    g.stroke(onhot, [[x + 32, 33], [x + 34.5, 35.5], [x + 39, 29]], ramp(f, 0.64, 0.7), 2);
    g.c.globalAlpha = 1;
  });
  // the same job, handed from desk to desk
  [0, 1, 2].forEach((i) => k.box(62 + i * 55, 34, 0, 38, 30, 6));
  const card = k.box(69, 41, 6, 24, 16, 12, "hot", true);
  k.onUpdate.push((t) => {
    const a = at(t), f = phase(t, 6), s = ramp(f, 0, 0.06) - ramp(f, 0.93, 1);
    card.position.x = 81 + a * 55; card.position.y = 6 + Math.sin((a % 1) * Math.PI) * 20;
    card.scale.setScalar(Math.max(0.001, s));
  });
};

const erp: Build = (k) => {
  const heights = [18, 30, 23, 38, 32, 46];
  const grow = (t: number, i: number) => { const f = phase(t, 5.5); return ramp(f, i * 0.035, 0.18 + i * 0.035) - ramp(f, 0.9, 1); };
  screen(k, (g, t) => {
    const { ink, mid, dim, hot } = g.p, f = phase(t, 5.5);
    g.rect(dim, 0, 0, 24, 112, 0); [12, 26, 40, 54].forEach((y, i) => g.rect(i === 1 ? hot : mid, 7, y, 10, 6));
    g.stroke(hot, heights.map((h, i) => [36 + i * 13, 58 - h]), ramp(f, 0.08, 0.45), 2.2);
    for (let i = 0; i < 3; i++) {
      g.c.globalAlpha = ramp(f, 0.2 + i * 0.07, 0.28 + i * 0.07) * (1 - ramp(f, 0.9, 1));
      g.rect(dim, 32, 70 + i * 13, 70, 10); g.rect(ink, 36, 73.5 + i * 13, 24, 3); g.rect(mid, 82, 73.5 + i * 13, 15, 3);
    }
    g.c.globalAlpha = 1;
    g.rect(dim, 112, 10, 54, 94, 4); g.text(ink, "Invoice", 118, 24, 9, "left", 600);
    [34, 43, 52].forEach((y) => { g.rect(mid, 118, y, 24, 3); g.rect(ink, 150, y, 10, 3); });
    g.text(ink, "₹", 118, 73, 10); g.rect(ink, 128, 66, 32, 6);
    const s = ramp(f, 0.48, 0.55);
    if (s > 0) {
      g.c.save(); g.c.globalAlpha = s * (1 - ramp(f, 0.92, 1)); g.c.translate(139, 89); g.c.rotate(-0.12); g.c.scale(2 - s, 2 - s);
      g.c.strokeStyle = hot; g.c.lineWidth = 1.6; g.c.strokeRect(-20, -7.5, 40, 15); g.text(hot, "PAID", 0, 3.6, 10, "center", 700); g.c.restore();
    }
  });
  const bars = heights.map((h, i) => k.box(70 + i * 24, 40, 0, 15, 15, h * 0.8, i === 5 ? "hot" : "steel", true));
  k.box(64, 34, 0, 147, 27, 2);
  k.onUpdate.push((t) => bars.forEach((m, i) => { m.scale.y = Math.max(0.06, grow(t, i)); }));
};

const app: Build = (k) => {
  screen(k, (g, t) => {
    const { ink, mid, dim, hot, onhot } = g.p, f = phase(t, 4);
    g.rect(ink, 44, 12, 46, 6); g.rect(mid, 44, 22, 30, 3); g.rect(dim, 44, 32, 122, 40, 4);
    g.stroke(hot, [[50, 62], [68, 54], [84, 58], [102, 44], [120, 50], [138, 40], [160, 37]], 1);
    [0, 1].forEach((i) => { g.rect(dim, 44 + i * 63, 79, 59, 25, 4); g.rect(mid, 50 + i * 63, 86, 34, 3); g.rect(ink, 50 + i * 63, 93, 22, 4); });
    const x = 180 - 72 * (ramp(f, 0.46, 0.58) - ramp(f, 0.9, 1));
    g.rect(hot, x, 7, 60, 19, 4); g.rect(onhot, x + 6, 12.5, 34, 3); g.rect(onhot, x + 6, 18.5, 22, 2.5);
  });
  k.box(48, 46, 0, 44, 5, 86);
  k.panel("front", 51, 51, 83, 38, 80, (g, t) => {
    const { ink, mid, dim, hot, bg } = g.p, f = phase(t, 4), press = ramp(f, 0.2, 0.25) - ramp(f, 0.25, 0.32);
    g.rect(bg, 0, 0, 38, 80, 0); g.rect(ink, 5, 8, 20, 4); g.rect(dim, 5, 17, 28, 22, 3); g.rect(mid, 5, 44, 28, 3); g.rect(mid, 5, 50, 18, 3);
    g.rect(hot, 5 + press * 2, 61 + press, 28 - press * 4, 11 - press * 2, 5);
  }, true);
  // a tap on the phone, sent across to the web app
  const msg = k.box(0, 0, 0, 9, 9, 9, "hot", true);
  k.onUpdate.push((t) => {
    const f = phase(t, 4), go = ramp(f, 0.25, 0.48);
    msg.position.set(lerp(70, 184, go), lerp(18, 96, go) + Math.sin(go * Math.PI) * 18, lerp(56, 30, go));
    msg.rotation.set(go * 5, go * 4, 0);
    msg.scale.setScalar(Math.max(0.001, Math.sin(go * Math.PI)));
  });
};

const improve: Build = (k) => {
  const at = (t: number) => { const f = phase(t, 6); return ramp(f, 0.12, 0.46) - ramp(f, 0.84, 1); };
  screen(k, (g, t) => {
    const { ink, mid, dim, hot, bg } = g.p;
    for (let i = 0; i < 7; i++) {
      for (let c = 0; c < 4; c++) { g.c.strokeStyle = mid; g.c.lineWidth = 0.7; g.c.strokeRect(8 + c * 40, 8 + i * 14, 38, 12); }
      g.rect(mid, 12, 12.5 + i * 14, 14 + (i % 3) * 7, 3, 0);
    }
    g.c.save(); g.c.beginPath(); g.c.rect(0, 0, 174 * at(t), 112); g.c.clip();
    g.rect(bg, 0, 0, 174, 112, 0); g.rect(ink, 10, 12, 60, 7); g.rect(mid, 10, 24, 40, 3.5); g.rect(hot, 132, 12, 32, 11, 5.5);
    [0, 1, 2].forEach((i) => { g.rect(dim, 10 + i * 53, 38, 48, 28, 4); g.rect(i ? ink : hot, 16 + i * 53, 46, 22, 5); g.rect(mid, 16 + i * 53, 55, 30, 3); });
    g.rect(dim, 10, 73, 154, 30, 4); g.stroke(hot, [[18, 95], [44, 87], [70, 90], [98, 81], [126, 84], [156, 78]]);
    g.c.restore();
  });
  // the scanner that turns the old system into the new one
  k.box(40, 27, 0, 186, 7, 3);
  const bar = k.box(0, 27, 3, 3, 5, 119, "hot", true);
  k.onUpdate.push((t) => { bar.position.x = 46 + 174 * at(t); });
};

const open: Build = (k) => {
  const spots = [[12, 12], [92, 12], [92, 60], [12, 60]];
  const place = (t: number, i: number) => {
    const s = t / 1.5, n = Math.floor(s), e = ramp(s - n, 0.35, 1), a = spots[(i + n) % 4], b = spots[(i + n + 1) % 4];
    return [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
  };
  screen(k, (g, t) => { for (let i = 0; i < 4; i++) { const [x, y] = place(t, i); g.rect(i ? (i % 2 ? g.p.mid : g.p.dim) : g.p.hot, x, y, 70, 40, 4); } });
  const cubes = [0, 1, 2, 3].map((i) => k.box(74 + i * 32, 40, 0, 18, 18, 18, i ? "steel" : "hot", true));
  k.onUpdate.push((t) => cubes.forEach((m, i) => { m.position.y = 3 + 7 * (1 + Math.sin(t * 2 - i * 0.8)); m.rotation.y = Math.sin(t * 0.9 - i * 0.8) * 0.8; }));
};

const PROJECTS: Record<string, Build> = {
  "Website or online store": store,
  "Internal business tool": internalTool,
  "ERP, CRM or billing": erp,
  "Mobile or web app": app,
  "Improve an existing system": improve,
};
export const buildProject = (name: string): Build => PROJECTS[name] ?? open;

/* ---- the stage they are at ---- */

const PAPER_INK = "#3a362f";
const sheet = (g: Pen) => g.rect("#f0ece4", 0, 0, g.w, g.h, 0);

const idea: Build = (k) => {
  const path = [[10, 10], [76, 10], [76, 54], [10, 54], [10, 10], [10, 20], [76, 20], [76, 30], [48, 30], [48, 46], [18, 46], [18, 30], [48, 30], [48, 38], [70, 38], [70, 46], [54, 46]];
  const at = (t: number) => ramp(phase(t, 7), 0.02, 0.8);
  let tip = path[0];
  k.box(56, 80, 0, 86, 64, 3, "paper");
  k.panel("top", 56, 80, 3, 86, 64, (g, t) => { sheet(g); tip = g.stroke(PAPER_INK, path, at(t), 1.8); }, true);
  const pencil = new THREE.Group();
  const wood = k.mesh(new THREE.ConeGeometry(3, 8, 6).rotateX(Math.PI).translate(0, 4, 0), "paper");
  const body = k.mesh(new THREE.CylinderGeometry(3, 3, 34, 6).translate(0, 25, 0), "hot");
  pencil.add(wood, body); pencil.rotation.set(0.35, 0, -0.5);
  k.group.add(pencil);
  k.onUpdate.push((t) => { const f = phase(t, 7); pencil.position.set(56 + tip[0], 3.6 + 12 * (ramp(f, 0.8, 0.86) - ramp(f, 0.97, 1)), 80 + tip[1]); });
};

const requirements: Build = (k) => {
  k.box(56, 80, 0, 86, 64, 4, "paper");
  k.box(86, 77, 4, 26, 7, 4);
  k.panel("top", 56, 80, 4, 86, 64, (g, t) => {
    sheet(g);
    const f = phase(t, 5);
    for (let i = 0; i < 4; i++) {
      const y = 11 + i * 12.5;
      g.c.strokeStyle = PAPER_INK; g.c.lineWidth = 1.2; g.c.strokeRect(10, y, 8, 8);
      g.rect(PAPER_INK, 25, y + 2.5, 48 - (i % 2) * 14, 3);
      const d = ramp(f, 0.06 + i * 0.13, 0.13 + i * 0.13);
      if (d > 0 && f < 0.95) g.stroke("#f0501a", [[11, y + 4], [14, y + 7.5], [21, y - 3]], d, 2.6);
    }
  }, true);
};

const existing: Build = (k) => {
  k.cable([98, 84], [98, 26]);
  k.box(72, 84, 0, 52, 48, 54);
  k.panel("front", 75, 132, 51, 46, 48, (g, t) => {
    g.rect(g.p.bg, 0, 0, 46, 48, 0);
    for (let i = 0; i < 3; i++) {
      g.rect(g.p.dim, 3, 3 + i * 15, 40, 12, 2); g.rect(g.p.mid, 16, 7.5 + i * 15, 22, 3);
      g.dot(phase(t, 1.3, i * 0.37) < 0.5 ? g.p.hot : g.p.mid, 9, 9 + i * 15, 2.2);
    }
  }, true);
};

const ready: Build = (k) => {
  k.box(60, 80, 0, 76, 64, 4);
  const layers = [0, 1, 2, 3].map((i) => k.box(76, 90, 4 + i * 10, 44, 44, 10, i === 3 ? "hot" : "steel", true));
  k.onUpdate.push((t) => {
    const f = phase(t, 5);
    layers.forEach((m, i) => {
      const a = ramp(f, 0.04 + i * 0.12, 0.15 + i * 0.12), out = ramp(f, 0.92, 1);
      m.position.y = 4 + i * 10 + (1 - a) * 30; m.scale.setScalar(Math.max(0.001, a * (1 - out)));
      m.rotation.y = (1 - a) * 1.2;
    });
  });
};

const STAGES: Record<string, Build> = { "Just an idea": idea, "Requirements ready": requirements, "Existing system or prototype": existing, "Ready to start": ready };
export const buildStage = (name: string): Build => STAGES[name] ?? idea;

/* ---- budget, tools, date and notes ---- */

export const LEVELS: Record<string, number> = { "Under ₹50,000": 1, "₹50,000 to ₹2 lakh": 2, "₹2 to ₹10 lakh": 3, "Over ₹10 lakh": 4 };
export const buildLevel = (i: number): Build => (k) => { k.box(192, 116, i * 16, 32, 32, 12); k.box(192, 116, i * 16 + 12, 32, 32, 3, "hot"); };
export const buildOpenBudget: Build = (k) => {
  const m = k.box(194, 118, 6, 28, 28, 18, "paper", true);
  k.box(192, 116, 0, 32, 32, 3);
  k.onUpdate.push((t) => { m.position.y = 9 + Math.sin(t * 2) * 3; m.rotation.y = t * 0.7; });
};

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
function wrap(text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/).map((w) => clip(w, width))) {
    if (line && line.length + word.length + 1 > width) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word;
  }
  return line ? [...lines, line] : lines;
}

/** Tool boxes, the date and the notes show the visitor's own words, so they read them as they type. */
export const buildTool = (i: number, text: () => string): Build => (k) => {
  const x = 38 + i * 60;
  k.cable([x + 26, 188], [x + 26, 26], i * 0.33);
  k.box(x, 188, 0, 52, 30, 22);
  k.panel("front", x + 2, 218, 20, 48, 18, (g) => { g.rect(g.p.bg, 0, 0, 48, 18, 0); g.text(g.p.ink, clip(text(), 10), 24, 12, 8.5, "center", 600); });
};
export const buildDate = (text: () => string): Build => (k) => {
  k.box(12, 54, 0, 7, 50, 56);
  k.panel("right", 19, 102, 54, 46, 52, (g) => {
    sheet(g); g.rect(g.p.hot, 0, 0, 46, 12, 0);
    wrap(text(), 9).slice(0, 3).forEach((l, i) => g.text(PAPER_INK, l, 23, 24 + i * 11, 9, "center", 600));
  });
};
export const buildNotes = (text: () => string): Build => (k) => {
  k.box(12, 114, 0, 7, 108, 74);
  k.panel("right", 19, 219, 71, 102, 68, (g, t) => {
    g.rect(g.p.bg, 0, 0, 102, 68, 0);
    const lines = wrap(text(), 19).slice(-5);
    lines.forEach((l, i) => g.text(g.p.ink, l, 7, 14 + i * 11.5, 9));
    if (phase(t, 1) < 0.5 && lines.length) {
      const last = lines[lines.length - 1];
      g.rect(g.p.hot, clamp01((9 + g.c.measureText(last).width) / 98) * 98, 6 + (lines.length - 1) * 11.5, 1.6, 10, 0);
    }
  }, true);
};
