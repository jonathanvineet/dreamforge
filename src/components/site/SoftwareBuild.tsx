"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { Piece, UNIT, palette, ramp } from "./workbench/bench";
import { LEVELS, buildDate, buildLevel, buildNotes, buildOpenBudget, buildProject, buildStage, buildTool } from "./workbench/pieces";

/* The software brief, built live in 3D. Each answer in the form adds a piece to the same plate and everything already
   there stays; changing an answer swaps only its own piece. Drag to turn it. */

export interface SoftwareBrief { project: string; stage: string; budget: string; date: string; tools: string; goal: string }

const splitTools = (s: string) => s.split(/,|;|\band\b/i).map((t) => t.trim()).filter(Boolean).slice(0, 3);
const FOV = 24, SPAN = 9.5, TILT = Math.PI / 6;

type Slot = { key: string; piece: Piece };
type Want = { key: string; cx: number; cy: number; delay?: number; build: (k: Piece) => void };

function createBench(host: HTMLElement) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const dpr = Math.min(2, devicePixelRatio || 1);
  renderer.setPixelRatio(dpr);
  renderer.localClippingEnabled = true;
  renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
  host.appendChild(renderer.domElement);
  const font = getComputedStyle(document.body).fontFamily;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 4, 60);
  const sky = new THREE.HemisphereLight(0xffffff, 0x8a8a92, 1.7);
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(1.5, 6, 5);
  scene.add(sky, key);

  // turn holds the rotation and the bump; bench holds everything in bench units, centred on the plate
  const turn = new THREE.Group(), bench = new THREE.Group();
  bench.scale.setScalar(UNIT); bench.position.set(-120 * UNIT, 0, -120 * UNIT);
  turn.add(bench); scene.add(turn);

  /* the plate: a dark slab under a field of dots that ripples wherever a piece lands */
  const slabMat = new THREE.MeshLambertMaterial();
  const slabGeo = new THREE.BoxGeometry(240, 10, 240).translate(120, -6, 120);
  const slabLine = new THREE.LineBasicMaterial({ transparent: true });
  const slabEdges = new THREE.EdgesGeometry(slabGeo);
  bench.add(new THREE.Mesh(slabGeo, slabMat), new THREE.LineSegments(slabEdges, slabLine));
  const grid: number[] = [];
  for (let x = 6; x < 240; x += 6) for (let y = 6; y < 240; y += 6) grid.push(x, 0, y);
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(grid), 3));
  const hits = [0, 1, 2, 3].map(() => new THREE.Vector3(0, 0, -99));
  const gridMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uHits: { value: hits }, uTime: { value: 0 }, uDpr: { value: dpr }, uInk: { value: new THREE.Color() }, uHot: { value: new THREE.Color() }, uSent: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform vec3 uHits[4]; uniform float uTime, uDpr; varying float vW;
      void main() {
        float w = 0.0;
        for (int i = 0; i < 4; i++) {
          float age = uTime - uHits[i].z, d = distance(position.xz, uHits[i].xy);
          float q = (d - age * 170.0) / 16.0;
          w += exp(-q * q) * exp(-age * 1.6) * step(0.0, age);
        }
        vW = min(1.0, w);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, vW * 9.0, 0.0), 1.0);
        gl_PointSize = uDpr * (1.2 + vW * 1.8);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk, uHot; uniform float uSent; varying float vW;
      void main() {
        if (length(gl_PointCoord - 0.5) > 0.5) discard;
        float h = max(vW, uSent * 0.7);
        gl_FragColor = vec4(mix(uInk, uHot, h), 0.24 + h * 0.7);
        #include <colorspace_fragment>
      }`,
  });
  const gridPoints = new THREE.Points(gridGeo, gridMat);
  gridPoints.frustumCulled = false;
  bench.add(gridPoints);

  /* dashed footprints: what the plate is still waiting for */
  const dash = new THREE.LineDashedMaterial({ transparent: true, dashSize: 5, gapSize: 4 });
  const footprints: Record<string, THREE.Line> = {};
  const footprint = (name: string, x: number, y: number, w: number, d: number) => {
    const g = new THREE.BufferGeometry().setFromPoints([[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]].map(([a, b]) => new THREE.Vector3(a, 0.6, b)));
    const l = new THREE.Line(g, dash);
    l.computeLineDistances(); bench.add(l); footprints[name] = l;
  };
  footprint("project", 40, 12, 186, 14); footprint("stage", 56, 80, 86, 64); footprint("budget", 192, 116, 32, 32);
  [0, 1, 2].forEach((i) => footprint(`tool${i}`, 38 + i * 60, 188, 52, 30));

  const slots = new Map<string, Slot>();
  const leaving = new Set<Piece>();
  const words: Record<string, string> = {};
  let sentGoal = 0, sent = 0;

  const theme = () => {
    const p = palette();
    slabMat.color.set(p.steel).multiplyScalar(0.8);
    slabLine.color.set(p.inkHex); slabLine.opacity = p.line;
    dash.color.set(p.inkHex); dash.opacity = p.line + 0.1;
    gridMat.uniforms.uInk.value.set(p.inkHex); gridMat.uniforms.uHot.value.set(p.hotHex);
    slots.forEach((s) => s.piece.theme());
    leaving.forEach((q) => q.theme());
    kick();
  };

  const want = (slot: string, w: Want | null) => {
    const now = slots.get(slot);
    if (now?.key === w?.key) return;
    if (now) { now.piece.leaving = true; leaving.add(now.piece); slots.delete(slot); }
    if (w) {
      const piece = new Piece(w.cx, w.cy, font, dpr, (now ? 0.25 : 0) + (w.delay ?? 0));
      bench.add(piece.group);
      w.build(piece);
      slots.set(slot, { key: w.key, piece: piece.seal() });
    }
  };

  const set = (b: SoftwareBrief, isSent: boolean) => {
    sentGoal = isSent ? 1 : 0;
    want("project", b.project ? { key: b.project, cx: 133, cy: 30, build: buildProject(b.project) } : null);
    want("stage", b.stage ? { key: b.stage, cx: 99, cy: 112, build: buildStage(b.stage) } : null);
    const level = LEVELS[b.budget] ?? 0, had = [0, 1, 2, 3].filter((i) => slots.has(`level${i}`)).length;
    for (let i = 0; i < 4; i++) want(`level${i}`, i < level ? { key: "on", cx: 208, cy: 132, delay: Math.max(0, i - had) * 0.18, build: buildLevel(i) } : null);
    want("budget", b.budget && !level ? { key: "open", cx: 208, cy: 132, build: buildOpenBudget } : null);
    const say = (slot: string, text: string, w: Omit<Want, "key">) => {
      if (text && words[slot] !== text) { words[slot] = text; slots.get(slot)?.piece.redraw(); }
      want(slot, text ? { key: "on", ...w } : null);
    };
    const tools = splitTools(b.tools);
    for (let i = 0; i < 3; i++) say(`tool${i}`, tools[i] ?? "", { cx: 64 + i * 60, cy: 203, build: buildTool(i, () => words[`tool${i}`]) });
    say("date", b.date.trim(), { cx: 16, cy: 79, build: buildDate(() => words.date) });
    say("goal", b.goal.trim(), { cx: 16, cy: 168, build: buildNotes(() => words.goal) });
    Object.entries(footprints).forEach(([name, line]) => { line.visible = name === "budget" ? !b.budget : !slots.has(name); });
    kick();
  };

  /* turning it */
  let yaw = 0, yawGoal = 0, held: { x: number; from: number } | null = null;
  const down = (e: PointerEvent) => { held = { x: e.clientX, from: yawGoal }; host.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (held) { yawGoal = THREE.MathUtils.clamp(held.from + (e.clientX - held.x) * 0.008, -0.95, 0.95); kick(); } };
  const up = () => { held = null; };
  host.addEventListener("pointerdown", down); host.addEventListener("pointermove", move);
  host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);

  let bump = 0, bumpV = 0, hitAt = 0, tick = 0;
  let raf = 0, last = performance.now(), t = 0, onScreen = true;
  function frame(now: number) {
    const dt = still ? 10 : Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now; tick++;
    // reduced motion holds every loop on one telling moment
    t = still ? 3.6 : t + dt;
    sent = still ? sentGoal : sent + (sentGoal - sent) * Math.min(1, dt * 2);
    yaw += (yawGoal - yaw) * (still ? 1 : Math.min(1, dt * 9));
    turn.rotation.y = yaw + (still ? 0 : Math.sin(t * 0.35) * 0.16);
    if (!still) { bumpV += (-bump * 260 - bumpV * 16) * dt; bump += bumpV * dt; turn.position.y = bump; }

    slots.forEach(({ piece }) => {
      piece.step(dt, t, turn.position.y, sent, tick % 2 === 0);
      if (!piece.landed && piece.gathered) {
        piece.landed = true;
        if (!still) { hits[hitAt++ % 4].set(piece.cx, piece.cy, t); bumpV -= 1.3; }
      }
    });
    leaving.forEach((q) => { if (!q.step(dt, t, turn.position.y, sent, false)) { q.dispose(); leaving.delete(q); } });
    gridMat.uniforms.uTime.value = t; gridMat.uniforms.uSent.value = ramp(sent, 0, 1);
    renderer.render(scene, camera);
    raf = onScreen && !still ? requestAnimationFrame(frame) : 0;
  }
  function kick() { if (!raf && onScreen) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const dist = SPAN / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * camera.aspect), flat = Math.cos(TILT) * dist * Math.SQRT1_2;
    camera.position.set(flat, 1.05 + Math.sin(TILT) * dist, flat);
    camera.lookAt(0, 1.05, 0);
    camera.updateProjectionMatrix();
    kick();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); });
  io.observe(host);
  const themeWatch = new MutationObserver(theme);
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  theme(); resize();

  return {
    set,
    dispose() {
      onScreen = false;
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); themeWatch.disconnect();
      host.removeEventListener("pointerdown", down); host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up); host.removeEventListener("pointercancel", up);
      slots.forEach((s) => s.piece.dispose()); leaving.forEach((q) => q.dispose());
      Object.values(footprints).forEach((l) => l.geometry.dispose());
      [slabGeo, slabEdges, gridGeo].forEach((g) => g.dispose());
      [slabMat, slabLine, gridMat, dash].forEach((m) => m.dispose());
      renderer.dispose(); renderer.domElement.remove();
    },
  };
}

export default function SoftwareBuild({ brief, sent = false }: { brief: SoftwareBrief; sent?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const bench = useRef<ReturnType<typeof createBench> | null>(null);
  const { project, stage, budget, date, tools, goal } = brief;

  useEffect(() => {
    if (!host.current) return;
    try { bench.current = createBench(host.current); } catch { host.current.hidden = true; } // no WebGL: the caption still keeps the list
    return () => { bench.current?.dispose(); bench.current = null; };
  }, []);
  useEffect(() => { bench.current?.set({ project, stage, budget, date, tools, goal }, sent); }, [project, stage, budget, date, tools, goal, sent]);

  const picks = [project, stage, budget && (LEVELS[budget] ? budget : "Budget open"), ...splitTools(tools)].filter(Boolean);
  return (
    <div className="bld">
      <div ref={host} className="bld-stage" aria-hidden="true" />
      <p className="bld-caption">
        {sent ? "Sent. We’ll take it from here." : picks.length ? picks.map((p, i) => <span key={`${i}-${p}`}>{p}</span>) : "Choose what you need and watch it come together here."}
      </p>
    </div>
  );
}
