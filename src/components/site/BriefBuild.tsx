"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { cloudOf, modulesOf, type BriefAnswers, type Cloud, type ModuleSpec } from "./briefShapes";

/* The brief, built live out of dots. There is one cloud and it is never replaced: each answer draws dots out of the
   modules already standing and forms its own, stacked on top, while the rest shift over to make room. Threads of dots
   run between the modules, and a warm line passes up through all of them. How far along the project is decides how
   settled the dots are: an idea shimmers, a project that is ready to start stands still. Drag to turn.

   The canvas covers the whole window, behind the form, and is only aimed at this column, so the cloud has no edges:
   shapes shed dots outward and loose dust carries on across the page. */

type Module = ModuleSpec & { cloud: Cloud | null; x: number; y: number; s: number };

const FOV = 28, LABEL = 34; // px kept under each shape for its label
const LOOSE: Record<string, number> = { "Just an idea": 0.03, "Requirements ready": 0.014, "Existing system or prototype": 0.008, "Ready to start": 0 };

function createCloud(host: HTMLElement, labels: HTMLElement) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = innerWidth < 820 ? 5500 : 12000, THREADS = Math.round(N * 0.07), DUST = Math.round(N * 0.08), MAIN = N - THREADS - DUST, dpr = Math.min(1.5, devicePixelRatio || 1);
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
  renderer.setPixelRatio(dpr);
  const canvas = renderer.domElement;
  canvas.className = "brief-build__canvas";
  host.appendChild(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 30);
  camera.position.z = 1 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)); // the view is exactly 2 units tall at z = 0

  /* every dot: where it is, how fast it moves, whose it is, and which point of that shape it holds */
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), look = new Float32Array(N * 2), rnd = new Float32Array(N);
  const owner: (Module | null)[] = new Array(N).fill(null), hold = new Uint16Array(N);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = 1.2 + Math.random() * 2.6;
    pos.set([Math.cos(a) * r, Math.sin(a) * r, (Math.random() - 0.5) * 2], i * 3);
    rnd[i] = Math.random(); hold[i] = Math.floor(Math.random() * 65535);
  }
  const geo = new THREE.BufferGeometry();
  const aPos = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), aLook = new THREE.BufferAttribute(look, 2).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("position", aPos); geo.setAttribute("aLook", aLook); geo.setAttribute("aR", new THREE.BufferAttribute(rnd, 1));
  const uniforms = {
    uTime: { value: 0 }, uSize: { value: dpr }, uBand: { value: -9 }, uSent: { value: 0 }, uGain: { value: 1 }, uFade: { value: 1 },
    uInk: { value: new THREE.Color() }, uHot: { value: new THREE.Color() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: /* glsl */ `
      attribute vec2 aLook; attribute float aR; // aLook: heat, opacity
      uniform float uTime, uSize, uBand, uSent;
      varying float vA, vHeat;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float b = (position.y - uBand) / 0.07, band = exp(-b * b);
        vHeat = clamp(max(aLook.x, max(band * 0.9, uSent * 0.8)), 0.0, 1.0);
        gl_PointSize = uSize * (1.15 + aR * 1.25 + band * 0.7) * 4.0 / -mv.z;
        vA = aLook.y * (0.4 + 0.45 * (0.5 + 0.5 * sin(uTime * 1.7 + aR * 60.0)) + band * 0.3);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk, uHot; uniform float uGain, uFade; varying float vA, vHeat;
      void main() {
        float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
        gl_FragColor = vec4(mix(uInk, uHot, vHeat), smoothstep(0.5, 0.12, d) * vA * uGain * uFade);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  let modules: Module[] = [], loose = 0, looseGoal = 0, sentGoal = 0;
  let raf = 0, last = 0, t = 0, onScreen = true, disposed = false;

  const theme = () => {
    const day = document.documentElement.dataset.theme === "day";
    uniforms.uInk.value.set(day ? 0x1d1a15 : 0xf2f2f7); uniforms.uHot.value.set(day ? 0xf0501a : 0xff5b1f);
    uniforms.uGain.value = day ? 0.8 : 0.95;
    mat.blending = day ? THREE.NormalBlending : THREE.AdditiveBlending;
    mat.needsUpdate = true;
    kick();
  };

  /* stack the modules from the bottom up, side by side once there are too many for one column */
  const arrange = () => {
    const w = host.clientWidth, h = host.clientHeight, n = modules.length;
    if (!w || !h || !n) return;
    const px = 2 / h, cols = n <= 3 ? 1 : n <= 8 ? 2 : 3, rows = Math.ceil(n / cols), cellH = 2 / rows;
    modules.forEach((m, i) => {
      const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), cellW = (w * px) / cols;
      const shape = m.cloud ?? { w: 1, h: 1 };
      m.s = Math.min((cellH - (LABEL + 14) * px) / shape.h, (cellW * (cols === 1 ? 0.92 : 0.82)) / shape.w, 1.25);
      m.x = ((i % cols) - (inRow - 1) / 2) * cellW;
      m.y = -1 + (row + 0.5) * cellH + (LABEL / 2) * px;
      const el = labels.querySelector<HTMLElement>(`[data-module="${CSS.escape(m.id)}"]`);
      if (el) {
        el.style.maxWidth = `${(cellW / px) * 0.94}px`;
        el.style.transform = `translate(${w / 2 + m.x / px}px, ${h / 2 - (m.y - (m.s * shape.h) / 2) / px + 10}px) translateX(-50%)`;
      }
    });
  };

  /* share the dots out evenly: modules with too many let some go, new ones take them */
  const share = () => {
    const main = MAIN, quota = Math.floor(main / modules.length), count = new Map(modules.map((m) => [m, 0])), free: number[] = [];
    for (let i = 0; i < main; i++) {
      const o = owner[i], c = o ? count.get(o) : undefined;
      if (o && c !== undefined && c < quota) count.set(o, c + 1); else free.push(i);
    }
    let at = 0;
    for (const i of free) {
      for (let k = 0; k < modules.length && count.get(modules[at])! >= quota; k++) at = (at + 1) % modules.length;
      owner[i] = modules[at]; count.set(modules[at], count.get(modules[at])! + 1);
      at = (at + 1) % modules.length;
    }
  };

  const set = (specs: ModuleSpec[], stage: string, isSent: boolean) => {
    looseGoal = LOOSE[stage] ?? 0.006; sentGoal = isSent ? 1 : 0;
    const wanted = new Map(specs.map((s) => [s.id, s]));
    const before = modules.map((m) => m.id).join("|");
    const kept = modules.filter((m) => wanted.has(m.id));
    for (const s of specs) if (!kept.some((m) => m.id === s.id)) kept.push({ ...s, shape: "", cloud: null, x: 0, y: 0, s: 1 });
    modules = kept;
    for (const m of modules) {
      const { shape } = wanted.get(m.id)!;
      if (m.shape === shape) continue;
      m.shape = shape;
      cloudOf(shape).then((cloud) => { if (!disposed && m.shape === shape) { m.cloud = cloud; arrange(); kick(); } }).catch(() => {});
    }
    if (modules.map((m) => m.id).join("|") !== before) share();
    arrange(); kick();
  };

  /* turning */
  let yaw = 0, yawGoal = 0, held: { x: number; from: number } | null = null;
  const down = (e: PointerEvent) => { held = { x: e.clientX, from: yawGoal }; host.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (held) { yawGoal = held.from + (e.clientX - held.x) * 0.009; kick(); } };
  const up = () => { held = null; };
  host.addEventListener("pointerdown", down); host.addEventListener("pointermove", move);
  host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);

  function frame(now: number) {
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
    last = now;
    if (!still) t += dt;
    yaw += (yawGoal - yaw) * (still ? 1 : Math.min(1, dt * 7));
    loose += (looseGoal - loose) * (still ? 1 : Math.min(1, dt * 2));
    uniforms.uSent.value += (sentGoal - uniforms.uSent.value) * (still ? 1 : Math.min(1, dt * 1.5));
    uniforms.uTime.value = t;
    uniforms.uBand.value = still ? -9 : -1.4 + ((t / 5.5) % 1) * 2.8;

    const turn = new Map(modules.map((m, i) => { const a = yaw + (still ? 0.35 : Math.sin(t * 0.42 + i * 0.9) * 0.42); return [m, [Math.cos(a), Math.sin(a)]] as const; }));
    const n = modules.length;
    // aim: the view is framed on this column, and the canvas shows everything around it as well
    const box = host.getBoundingClientRect(), vw = canvas.clientWidth, vh = canvas.clientHeight;
    camera.setViewOffset(box.width, box.height, -box.left, -box.top, vw, vh);
    uniforms.uFade.value = Math.min(1, Math.max(0, (Math.min(vh, box.bottom) - Math.max(0, box.top)) / (box.height * 0.4)));
    const wide = (vw / box.height) * 1.6;
    for (let i = 0; i < N; i++) {
      const j = i * 3, r = rnd[i];
      let x = 0, y = 0, z = 0, alpha = 1, warm = 0;
      const m = i < MAIN ? owner[i] : null;
      if (m) {
        const [c, s] = turn.get(m) ?? [1, 0], pts = m.cloud?.pts;
        let px: number, py: number, pz: number;
        if (pts) { const k = (hold[i] % (pts.length / 3)) * 3; px = pts[k]; py = pts[k + 1]; pz = pts[k + 2]; }
        else { const a = r * 40; px = Math.cos(a) * 0.4; py = Math.sin(a * 1.7) * 0.4; pz = Math.sin(a) * 0.4; } // still loading: a loose ball
        px += Math.sin(t * 1.1 + r * 70) * loose; py += Math.cos(t * 0.9 + r * 47) * loose;
        // a few dots are always coming loose and drifting off, so no outline ends in a clean edge
        if ((r * 13) % 1 > 0.86) { const e = (r * 97 + t * 0.05) % 1, out = 1 + e * (0.25 + ((r * 31) % 1) * 0.8); px *= out; py *= out; pz = pz * out + e * 0.2; alpha = Math.sin(e * Math.PI) * 0.8; }
        x = m.x + (px * c + pz * s) * m.s; y = m.y + py * m.s; z = (pz * c - px * s) * m.s;
      } else if (i >= MAIN + THREADS) {
        // dust: across the whole page, thinning out above and below
        const u = (r * 57) % 1, v = (r * 311) % 1;
        x = (u * 2 - 1) * wide + Math.sin(t * 0.11 + r * 60) * 0.14; y = (v * 2 - 1) * 1.9 + Math.cos(t * 0.09 + r * 90) * 0.14; z = ((r * 733) % 1) * 1.6 - 1;
        alpha = 0.55 * (1 - Math.abs(v * 2 - 1) * 0.8);
      } else if (n > 1) {
        // a thread from one module to the next, bowed out so it stays clear of the labels
        const a = modules[i % (n - 1)], b = modules[(i % (n - 1)) + 1], f = (r + t * 0.1) % 1, g = 1 - f;
        const dx = b.x - a.x, dy = b.y - a.y, side = (i % (n - 1)) % 2 ? 0.55 : -0.55, tw = f * 12 + r * 6.283;
        x = a.x * g + b.x * f + 4 * f * g * -dy * side * 0.7 + Math.cos(tw) * 0.012;
        y = a.y * g + b.y * f + 4 * f * g * dx * side * 0.3 + Math.sin(tw) * 0.012; z = 0.25 * f * g;
        alpha = Math.sin(f * Math.PI); warm = 0.75;
      } else if (n === 1) {
        // on its own, the module sits in a slow, loose haze that thins as it spreads
        const m0 = modules[0], q = (r * 41) % 1, far = (0.35 + q * q * 1.7) * m0.s, a = r * 6.283 * 9 + t * (0.12 - q * 0.07);
        x = m0.x + Math.cos(a) * far * 1.25; y = m0.y + Math.sin(a) * far * 0.85; z = Math.sin(a * 1.3) * 0.5; alpha = 0.75 * (1 - q);
      }
      const ex = x - pos[j], ey = y - pos[j + 1], ez = z - pos[j + 2];
      if (still) { pos[j] = x; pos[j + 1] = y; pos[j + 2] = z; }
      else {
        // a soft, critically damped spring with a slight curl, so dots sweep into place and any change blends in
        const w = 3.4 + r * 3.2, k = w * w * dt, d = 2 * w * dt;
        vel[j] += (ex - ey * 0.35) * k - vel[j] * d; vel[j + 1] += (ey + ex * 0.35) * k - vel[j + 1] * d; vel[j + 2] += ez * k - vel[j + 2] * d;
        pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
        warm = Math.max(warm, Math.min(1, (Math.abs(ex) + Math.abs(ey)) * 1.8 - 0.12));
      }
      look[i * 2] = Math.max(0, warm); look[i * 2 + 1] = alpha;
    }
    aPos.needsUpdate = true; aLook.needsUpdate = true;
    renderer.render(scene, camera);
    raf = onScreen && !still ? requestAnimationFrame(frame) : 0;
  }
  function kick() { if (!raf && onScreen && !disposed) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    arrange(); kick();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host); ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; canvas.style.visibility = onScreen ? "visible" : "hidden"; kick(); });
  io.observe(host);
  const onScroll = () => { if (still) kick(); };
  addEventListener("scroll", onScroll, { passive: true });
  const themeWatch = new MutationObserver(theme);
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  theme(); resize();

  return {
    set,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); themeWatch.disconnect(); removeEventListener("scroll", onScroll);
      host.removeEventListener("pointerdown", down); host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up); host.removeEventListener("pointercancel", up);
      geo.dispose(); mat.dispose(); renderer.dispose(); canvas.remove();
    },
  };
}

/** Any set of modules, formed out of dots. Pass a stable `modules` array; a changed shape flows into the new one. */
export function DotModules({ modules, stage = "", sent }: { modules: ModuleSpec[]; stage?: string; sent: boolean }) {
  const host = useRef<HTMLDivElement>(null), labels = useRef<HTMLDivElement>(null);
  const cloud = useRef<ReturnType<typeof createCloud> | null>(null);

  useEffect(() => {
    if (!host.current || !labels.current) return;
    try { cloud.current = createCloud(host.current, labels.current); } catch { labels.current.classList.add("is-list"); } // no WebGL: the labels still list the brief
    return () => { cloud.current?.dispose(); cloud.current = null; };
  }, []);
  useEffect(() => { cloud.current?.set(modules, stage, sent); }, [modules, stage, sent]);

  return (
    <div className="brief-build" aria-hidden="true">
      <div ref={host} className="brief-build__dots" />
      <div ref={labels} className="brief-build__labels">{modules.map((m) => <span key={m.id} data-module={m.id}>{m.label}</span>)}</div>
    </div>
  );
}

export default function BriefBuild({ topic, topicLabel, projects, stage, budget, date, tools, goal, sent }: BriefAnswers & { sent: boolean }) {
  const joined = projects.join("|");
  const modules = useMemo(
    () => modulesOf({ topic, topicLabel, projects: joined ? joined.split("|") : [], stage, budget, date, tools, goal }),
    [topic, topicLabel, joined, stage, budget, date, tools, goal],
  );
  return <DotModules modules={modules} stage={stage} sent={sent} />;
}
