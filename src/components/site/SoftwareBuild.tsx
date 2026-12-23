"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { projectsOf } from "@/lib/enquiries";
import { Piece, UNIT, palette, phase, ramp } from "./workbench/bench";
import { LEVELS, LOW, S, TALL, budgetFloor, dateFloor, notesFloor, productFloor, stageFloor, toolsFloor, type Brief } from "./workbench/pieces";

/* The software brief as one tower, built live in 3D. Every answer lands as a new floor on top of the last, in the order
   it was given. The floors belong together: they share one brief (see pieces.ts), and sparks climb the corner from each
   floor to the products it feeds. Drag to turn it. */

export interface SoftwareBrief { projects: string; stage: string; budget: string; date: string; tools: string; goal: string }

const splitTools = (s: string) => s.split(/,|;|\band\b/i).map((t) => t.trim()).filter(Boolean).slice(0, 3);
const FOV = 24, TILT = THREE.MathUtils.degToRad(24), PLATE = 200, INSET = (PLATE - S) / 2, GAP = 4;

type Floor = { slot: string; key: string; piece: Piece };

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
  const camera = new THREE.PerspectiveCamera(FOV, 1, 2, 160);
  const sky = new THREE.HemisphereLight(0xffffff, 0x8a8a92, 1.7);
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(1.5, 6, 5);
  scene.add(sky, key);

  // turn holds the rotation and the bump; bench holds everything in bench units, centred on the plate
  const turn = new THREE.Group(), bench = new THREE.Group();
  bench.scale.setScalar(UNIT); bench.position.set((-PLATE / 2) * UNIT, 0, (-PLATE / 2) * UNIT);
  turn.add(bench); scene.add(turn);

  /* the plate: a dark slab under a field of dots that ripples wherever a piece lands */
  const slabMat = new THREE.MeshLambertMaterial();
  const slabGeo = new THREE.BoxGeometry(PLATE, 10, PLATE).translate(PLATE / 2, -6, PLATE / 2);
  const slabLine = new THREE.LineBasicMaterial({ transparent: true });
  const slabEdges = new THREE.EdgesGeometry(slabGeo);
  bench.add(new THREE.Mesh(slabGeo, slabMat), new THREE.LineSegments(slabEdges, slabLine));
  const grid: number[] = [];
  for (let x = 5; x < PLATE; x += 5) for (let y = 5; y < PLATE; y += 5) grid.push(x, 0, y);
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

  /* the empty plot: where the first floor goes */
  const dash = new THREE.LineDashedMaterial({ transparent: true, dashSize: 5, gapSize: 4 });
  const plotGeo = new THREE.BufferGeometry().setFromPoints([[0, 0], [S, 0], [S, S], [0, S], [0, 0]].map(([a, b]) => new THREE.Vector3(INSET + a, 0.6, INSET + b)));
  const plot = new THREE.Line(plotGeo, dash);
  plot.computeLineDistances(); bench.add(plot);

  /* the riser up the near corner, and the sparks that run along it between related floors */
  const riserMat = new THREE.MeshBasicMaterial(), sparkMat = new THREE.MeshBasicMaterial();
  const riserGeo = new THREE.BoxGeometry(1.4, 1, 1.4).translate(0, 0.5, 0), sparkGeo = new THREE.SphereGeometry(3.2, 12, 8);
  const riser = new THREE.Mesh(riserGeo, riserMat);
  riser.position.set(PLATE - INSET + 5, 0, PLATE - INSET + 5); bench.add(riser);
  const sparks = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(sparkGeo, sparkMat); m.visible = false; m.position.copy(riser.position); bench.add(m); return { m, lap: -1 }; });

  let floors: Floor[] = [];
  const leaving = new Set<Piece>();
  const brief: Brief = { projects: [], stage: "", budget: "", date: "", tools: [], goal: "" };
  let sentGoal = 0, sent = 0;

  const theme = () => {
    const p = palette();
    slabMat.color.set(p.steel).multiplyScalar(0.8);
    slabLine.color.set(p.inkHex); slabLine.opacity = p.line;
    dash.color.set(p.inkHex); dash.opacity = p.line + 0.1;
    riserMat.color.set(p.steel); sparkMat.color.set(p.hotHex);
    gridMat.uniforms.uInk.value.set(p.inkHex); gridMat.uniforms.uHot.value.set(p.hotHex);
    floors.forEach((s) => s.piece.theme());
    leaving.forEach((q) => q.theme());
    kick();
  };

  const heightBelow = (n: number) => floors.slice(0, n).reduce((z, f) => z + f.piece.height + GAP, 1);

  const set = (b: SoftwareBrief, isSent: boolean) => {
    sentGoal = isSent ? 1 : 0;
    Object.assign(brief, { projects: projectsOf(b.projects), stage: b.stage, budget: b.budget, date: b.date.trim(), tools: splitTools(b.tools), goal: b.goal.trim() });

    const want = new Map<string, { key: string; build: (k: Piece, b: Brief) => void }>();
    brief.projects.forEach((p) => want.set(`project:${p}`, { key: p, build: productFloor(p) }));
    if (brief.stage) want.set("stage", { key: brief.stage, build: stageFloor(brief.stage) });
    if (brief.budget) want.set("budget", { key: "on", build: budgetFloor });
    if (brief.tools.length) want.set("tools", { key: "on", build: toolsFloor });
    if (brief.date) want.set("date", { key: "on", build: dateFloor });
    if (brief.goal) want.set("goal", { key: "on", build: notesFloor });

    const make = (slot: string, delay: number): Floor => {
      const { key, build } = want.get(slot)!;
      const piece = new Piece(slot.startsWith("project:") ? TALL : LOW, font, dpr, delay);
      piece.group.position.set(INSET, 0, INSET);
      bench.add(piece.group);
      build(piece, brief);
      return { slot, key, piece: piece.seal() };
    };
    const leave = (piece: Piece) => { piece.leaving = true; leaving.add(piece); };

    // drop what was withdrawn, swap what changed in its own place, and stack anything new on top
    floors = floors.flatMap((f) => {
      const w = want.get(f.slot);
      if (w?.key === f.key) return [f];
      leave(f.piece);
      if (!w) return [];
      const next = make(f.slot, 0.25);
      next.piece.z = f.piece.z;
      return [next];
    });
    let added = 0;
    for (const slot of want.keys()) {
      if (floors.some((f) => f.slot === slot)) continue;
      const next = make(slot, added++ * 0.3);
      floors.push(next);
      next.piece.z = heightBelow(floors.length - 1);
    }
    floors.forEach((f) => f.piece.redraw());
    plot.visible = floors.length === 0;
    kick();
  };

  /* turning it */
  let yaw = 0, yawGoal = 0, held: { x: number; from: number } | null = null;
  const down = (e: PointerEvent) => { held = { x: e.clientX, from: yawGoal }; host.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (held) { yawGoal = THREE.MathUtils.clamp(held.from + (e.clientX - held.x) * 0.008, -0.95, 0.95); kick(); } };
  const up = () => { held = null; };
  host.addEventListener("pointerdown", down); host.addEventListener("pointermove", move);
  host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);

  let bump = 0, bumpV = 0, hitAt = 0, tick = 0, tall = 0;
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

    const ease = still ? 1 : Math.min(1, dt * 6);
    floors.forEach(({ piece }, i) => {
      piece.z += (heightBelow(i) - piece.z) * ease;
      piece.step(dt, t, turn.position.y, sent, tick % 2 === 0, i === floors.length - 1);
      if (!piece.landed && piece.gathered) {
        piece.landed = true;
        if (!still) { hits[hitAt++ % 4].set(PLATE / 2, PLATE / 2, t); bumpV -= 1.3; }
        // the whole tower feels a new floor
        floors.forEach((f) => { f.piece.heat = 1; });
      }
    });
    leaving.forEach((q) => { if (!q.step(dt, t, turn.position.y, sent, false, false)) { q.dispose(); leaving.delete(q); } });

    // every floor feeds the products; each product passes on to the next one
    const middle = (f: Floor) => f.piece.z + f.piece.height / 2, products = floors.filter((f) => f.slot.startsWith("project:") && f.piece.landed);
    sparks.forEach((s, i) => {
      const from = floors[i], n = products.indexOf(from), lapAt = t / 1.7 + i * 0.37, lap = Math.floor(lapAt);
      const to = n >= 0 ? products[(n + 1) % products.length] : products[(lap + i) % products.length];
      s.m.visible = !still && !!from && !!to && from !== to && from.piece.landed;
      if (!s.m.visible) return;
      const go = phase(lapAt, 1);
      s.m.position.y = THREE.MathUtils.lerp(middle(from), middle(to), ramp(go, 0.05, 0.8));
      s.m.scale.setScalar(Math.max(0.001, Math.sin(Math.min(1, go / 0.9) * Math.PI) ** 0.4));
      if (go > 0.78 && s.lap !== lap) { s.lap = lap; to.piece.heat = Math.max(to.piece.heat, 0.8); }
    });

    const goal = heightBelow(floors.length);
    if (Math.abs(goal - tall) > 0.05) { tall += (goal - tall) * (still ? 1 : Math.min(1, dt * 3.5)); frameTower(); }
    riser.scale.y = Math.max(0.001, tall - GAP); riser.visible = floors.length > 1;
    gridMat.uniforms.uTime.value = t; gridMat.uniforms.uSent.value = ramp(sent, 0, 1);
    renderer.render(scene, camera);
    raf = onScreen && !still ? requestAnimationFrame(frame) : 0;
  }
  /* step back as the tower grows, so all of it stays in view */
  function frameTower() {
    const half = (PLATE / 2) * Math.SQRT2, low = -half * Math.sin(TILT) - 10, high = (tall + 64) * Math.cos(TILT) + 12;
    const reach = Math.max((high - low) * 1.14, (half * 2 * 1.14) / camera.aspect) * UNIT;
    const dist = reach / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))), y = ((high + low) / 2 / Math.cos(TILT)) * UNIT, flat = Math.cos(TILT) * dist * Math.SQRT1_2;
    camera.position.set(flat, y + Math.sin(TILT) * dist, flat);
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
  }
  function kick() { if (!raf && onScreen) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    frameTower();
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
      floors.forEach((s) => s.piece.dispose()); leaving.forEach((q) => q.dispose());
      [slabGeo, slabEdges, gridGeo, plotGeo, riserGeo, sparkGeo].forEach((g) => g.dispose());
      [slabMat, slabLine, gridMat, dash, riserMat, sparkMat].forEach((m) => m.dispose());
      renderer.dispose(); renderer.domElement.remove();
    },
  };
}

export default function SoftwareBuild({ brief, sent = false }: { brief: SoftwareBrief; sent?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const bench = useRef<ReturnType<typeof createBench> | null>(null);
  const { projects, stage, budget, date, tools, goal } = brief;

  useEffect(() => {
    if (!host.current) return;
    try { bench.current = createBench(host.current); } catch { host.current.hidden = true; } // no WebGL: the caption still keeps the list
    return () => { bench.current?.dispose(); bench.current = null; };
  }, []);
  useEffect(() => { bench.current?.set({ projects, stage, budget, date, tools, goal }, sent); }, [projects, stage, budget, date, tools, goal, sent]);

  const picks = [...projectsOf(projects), stage, budget && (LEVELS[budget] ? budget : "Budget open"), ...splitTools(tools)].filter(Boolean);
  return (
    <div className="bld">
      <div ref={host} className="bld-stage" aria-hidden="true" />
      <p className="bld-caption">
        {sent ? "Sent. We’ll take it from here." : picks.length ? picks.map((p, i) => <span key={`${i}-${p}`}>{p}</span>) : "Choose what you need and watch it stack up here."}
      </p>
    </div>
  );
}
