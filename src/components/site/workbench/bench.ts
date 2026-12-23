import * as THREE from "three";

/* The 3D tower behind the software brief. Laid out in bench units: x runs right, y runs toward you, z is up. Every
   floor arrives the way everything on this site does: dots gather out of the dark into its outline, then its body
   prints upward on top of the floor below. */

export const UNIT = 1 / 40;

export type Palette = { ink: string; bg: string; mid: string; dim: string; hot: string; onhot: string; steel: number; paper: number; hotHex: number; inkHex: number; line: number; dots: number };
export function palette(): Palette {
  const day = document.documentElement.dataset.theme === "day";
  return day
    ? { ink: "#1b1813", bg: "#f7f2e8", mid: "rgba(27,24,19,.32)", dim: "rgba(27,24,19,.1)", hot: "#f0501a", onhot: "#fffaf2", steel: 0xd9d0bf, paper: 0xffffff, hotHex: 0xf0501a, inkHex: 0x1d1a15, line: 0.3, dots: 0.6 }
    : { ink: "#f3f3f1", bg: "#0b0b0c", mid: "rgba(255,255,255,.3)", dim: "rgba(255,255,255,.1)", hot: "#ff5b1f", onhot: "#0b0b0c", steel: 0x26262b, paper: 0xb9b6af, hotHex: 0xff5b1f, inkHex: 0xf2f2f7, line: 0.26, dots: 0.75 };
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** eased 0→1 while t goes from a to b */
export const ramp = (t: number, a: number, b: number) => { const v = clamp01((t - a) / (b - a)); return v * v * (3 - 2 * v); };
export const phase = (t: number, seconds: number, offset = 0) => (((t / seconds + offset) % 1) + 1) % 1;

export type Draw = (g: Pen, t: number) => void;

/** A few drawing words over canvas 2D, in the panel's own units. */
export class Pen {
  constructor(readonly c: CanvasRenderingContext2D, readonly w: number, readonly h: number, readonly p: Palette, readonly font: string) {}
  /** sketch mode: shapes become outlines, for a product that is still an idea */
  wire = false;
  rect(fill: string, x: number, y: number, w: number, h: number, r = 1.5) { this.c.fillStyle = fill; this.c.beginPath(); this.c.roundRect(x, y, Math.max(0, w), Math.max(0, h), r); if (this.wire && fill !== this.p.bg) { this.c.strokeStyle = this.p.ink; this.c.lineWidth = 0.9; this.c.stroke(); } else this.c.fill(); }
  dot(fill: string, x: number, y: number, r: number) { this.c.fillStyle = fill; this.c.beginPath(); this.c.arc(x, y, Math.max(0, r), 0, 7); this.c.fill(); }
  text(fill: string, s: string, x: number, y: number, size: number, align: CanvasTextAlign = "left", weight = 500) { this.c.fillStyle = fill; this.c.textAlign = align; this.c.font = `${weight} ${size}px ${this.font}`; this.c.fillText(s, x, y); }
  /** a polyline drawn up to k of its length; returns where the tip is */
  stroke(color: string, points: number[][], k = 1, width = 2): number[] {
    const seg = points.slice(1).map((q, i) => Math.hypot(q[0] - points[i][0], q[1] - points[i][1]));
    let left = seg.reduce((a, b) => a + b, 0) * clamp01(k), tip = points[0];
    const c = this.c;
    c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = "round";
    c.beginPath(); c.moveTo(tip[0], tip[1]);
    for (let i = 0; i < seg.length && left > 0; i++) {
      const f = Math.min(1, left / (seg[i] || 1));
      tip = [points[i][0] + (points[i + 1][0] - points[i][0]) * f, points[i][1] + (points[i + 1][1] - points[i][1]) * f];
      c.lineTo(tip[0], tip[1]); left -= seg[i];
    }
    if (k > 0) c.stroke();
    return tip;
  }
}

const HOT = new THREE.Color();
type Tone = "steel" | "paper" | "hot";
const ENTER = 1.5, LEAVE = 0.45, GATHER = 0.55;

const dotVertex = /* glsl */ `
  attribute vec3 aFrom; attribute float aR;
  uniform float uMix, uTime, uDpr;
  varying float vA, vHeat;
  void main() {
    float m = clamp((uMix - aR * 0.35) / 0.65, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 p = mix(aFrom, position, m);
    float tw = m * 9.0 + aR * 6.2832;
    p += vec3(cos(tw), sin(tw * 0.7), sin(tw)) * sin(m * 3.14159) * (10.0 + aR * 26.0);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_Position.z -= 0.002 * gl_Position.w;
    gl_PointSize = uDpr * (1.1 + aR * 1.3 + sin(m * 3.14159) * 1.2);
    vHeat = 1.0 - m;
    vA = smoothstep(0.02, 0.4, m) * (0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * 1.7 + aR * 60.0)));
  }`;
const dotFragment = /* glsl */ `
  uniform vec3 uInk, uHot; uniform float uGain, uSent;
  varying float vA, vHeat;
  void main() {
    float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
    gl_FragColor = vec4(mix(uInk, uHot, max(vHeat, uSent)), smoothstep(0.5, 0.15, d) * vA * uGain);
    #include <colorspace_fragment>
  }`;

/** One floor of the tower. */
export class Piece {
  readonly group = new THREE.Group();
  /** what stands on this floor's roof; folds away once another floor lands on it */
  readonly cap = new THREE.Group();
  private into: THREE.Group = this.group;
  private open = 0;
  /** glows when something reaches this floor, then cools */
  heat = 0;
  z = 0;
  p = 0;
  leaving = false;
  landed = false;
  onUpdate: ((t: number) => void)[] = [];
  private plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), -1e3);
  private mats: Record<Tone, THREE.MeshLambertMaterial>;
  private line = new THREE.LineBasicMaterial({ transparent: true, clippingPlanes: [this.plane] });
  private dots?: THREE.ShaderMaterial;
  private samples: number[] = [];
  private panels: { paint: (t: number) => void; live: boolean; dirty: boolean }[] = [];
  private pal: Palette;

  constructor(readonly height: number, private font: string, private dpr: number, delay = 0) {
    this.p = -delay;
    this.cap.position.y = height;
    this.group.add(this.cap);
    this.pal = palette();
    const lambert = () => new THREE.MeshLambertMaterial({ clippingPlanes: [this.plane], polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    this.mats = { steel: lambert(), paper: lambert(), hot: lambert() };
    this.theme();
  }

  theme() {
    const p = (this.pal = palette());
    this.mats.steel.color.set(p.steel); this.mats.paper.color.set(p.paper);
    this.mats.hot.color.set(p.hotHex); this.mats.hot.emissive.set(p.hotHex).multiplyScalar(0.35);
    this.line.color.set(p.inkHex); this.line.opacity = p.line;
    if (this.dots) { this.dots.uniforms.uInk.value.set(p.inkHex); this.dots.uniforms.uHot.value.set(p.hotHex); this.dots.uniforms.uGain.value = p.dots; }
    this.redraw();
  }
  redraw() { this.panels.forEach((q) => { q.dirty = true; }); }

  /** Everything added from here on stands on the roof, measured from the roof. */
  roof() { this.into = this.cap; }

  /** A block, its origin on its own base so it can grow from it. `moving` blocks get no dots of their own. */
  box(x: number, y: number, z: number, w: number, d: number, h: number, tone: Tone = "steel", moving = false) {
    const geo = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
    const mesh = new THREE.Mesh(geo, this.mats[tone]);
    mesh.position.set(x + w / 2, z, y + d / 2);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), this.line));
    this.into.add(mesh);
    if (!moving && this.into === this.group) this.scatter(x, y, z, w, d, h);
    return mesh;
  }
  private scatter(x: number, y: number, z: number, w: number, d: number, h: number) {
    const size = [w, h, d], at = [x, z, y];
    const n = Math.round(Math.min(900, 90 + (w + d + h) * 1.8));
    for (let i = 0; i < n; i++) {
      const v = [Math.random(), Math.random(), Math.random()];
      const a = Math.floor(Math.random() * 3);
      v[a] = Math.round(v[a]);                                                   // onto a face…
      if (Math.random() < 0.72) { const b = (a + 1 + Math.floor(Math.random() * 2)) % 3; v[b] = Math.round(v[b]); } // …mostly onto an edge
      for (let k = 0; k < 3; k++) this.samples.push(at[k] + v[k] * size[k]);
    }
  }
  mesh(geo: THREE.BufferGeometry, tone: Tone) { const m = new THREE.Mesh(geo, this.mats[tone]); this.into.add(m); return m; }

  /** A drawn surface. x, y, z is its top-left corner as you face it. */
  panel(on: "front" | "right" | "top", x: number, y: number, z: number, w: number, h: number, draw: Draw, live = false) {
    const res = 5;
    const canvas = document.createElement("canvas");
    canvas.width = w * res; canvas.height = h * res;
    const ctx = canvas.getContext("2d")!;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, clippingPlanes: [this.plane] }));
    if (on === "front") m.position.set(x + w / 2, z - h / 2, y + 0.4);
    if (on === "right") { m.position.set(x + 0.4, z - h / 2, y - w / 2); m.rotation.y = Math.PI / 2; }
    if (on === "top") { m.position.set(x + w / 2, z + 0.4, y + h / 2); m.rotation.x = -Math.PI / 2; }
    this.into.add(m);
    this.panels.push({
      live, dirty: true,
      paint: (t) => {
        ctx.setTransform(res, 0, 0, res, 0, 0);
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, w, h);
        draw(new Pen(ctx, w, h, this.pal, this.font), t);
        map.needsUpdate = true;
      },
    });
    return m;
  }

  /** Call once the blocks are in: makes the cloud that builds them. */
  seal() {
    const n = this.samples.length / 3;
    const from = new Float32Array(n * 3), rnd = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 90;
      from.set([84 + Math.cos(a) * r, 30 + Math.random() * 130, 84 + Math.sin(a) * r], i * 3);
      rnd[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(this.samples), 3));
    geo.setAttribute("aFrom", new THREE.BufferAttribute(from, 3));
    geo.setAttribute("aR", new THREE.BufferAttribute(rnd, 1));
    this.dots = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, vertexShader: dotVertex, fragmentShader: dotFragment,
      uniforms: { uMix: { value: 0 }, uTime: { value: 0 }, uDpr: { value: this.dpr }, uInk: { value: new THREE.Color() }, uHot: { value: new THREE.Color() }, uGain: { value: 1 }, uSent: { value: 0 } },
    });
    const points = new THREE.Points(geo, this.dots);
    points.frustumCulled = false;
    this.group.add(points);
    this.theme();
    return this;
  }

  /** returns false once it has left the plate */
  step(dt: number, t: number, floor: number, sent: number, paintLive: boolean, topmost: boolean) {
    this.p = this.leaving ? Math.min(this.p, 1) - dt / LEAVE : Math.min(1, this.p + dt / ENTER);
    const print = ramp(this.p, 0.42, 1);
    this.plane.constant = this.p >= 1 ? 1e3 : this.p <= 0.42 ? -1e3 : floor + (this.z + print * (this.height + 80) - 1) * UNIT;
    this.group.position.y = this.z;
    this.open += ((topmost ? 1 : 0) - this.open) * Math.min(1, dt * 7);
    this.cap.scale.setScalar(Math.max(0.001, this.open)); this.cap.visible = this.open > 0.02;
    this.cap.position.x = this.cap.position.z = 84 * (1 - this.open);
    this.heat = Math.max(0, this.heat - dt * 1.4);
    this.line.color.set(this.pal.inkHex).lerp(HOT.set(this.pal.hotHex), this.heat); this.line.opacity = this.pal.line + this.heat * 0.6;
    if (this.dots) {
      this.dots.uniforms.uMix.value = clamp01(this.p / GATHER);
      this.dots.uniforms.uTime.value = t; this.dots.uniforms.uSent.value = sent;
    }
    this.onUpdate.forEach((f) => f(t));
    this.panels.forEach((q) => { if (q.dirty || (q.live && paintLive)) { q.paint(t); q.dirty = false; } });
    return !(this.leaving && this.p <= 0);
  }
  get gathered() { return this.p >= 0.42; }

  dispose() {
    this.group.removeFromParent();
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.MeshBasicMaterial | undefined;
      mat?.map?.dispose(); mat?.dispose();
    });
    Object.values(this.mats).forEach((m) => m.dispose());
    this.line.dispose();
  }
}
