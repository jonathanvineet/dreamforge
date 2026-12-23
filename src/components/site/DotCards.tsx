"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import * as THREE from "three";
import type { CustomerCard } from "@/content/customers";
import { Stars } from "./Stars";

/* A row of cards that scrolls sideways, drawn in dots: each card's outline and its words gather out of loose dots as it
   comes to the middle and scatter again as it leaves. The same words are in the page as text for screen readers, and
   show plainly if there is no WebGL.
   On its own it is moved by swipe, sideways scroll, the arrows or focus. The landing passes `pinned`, and then the
   page's scroll moves it. */

export interface Pinned {
  /** where the row is (0 = first card) and how present it is (0 to 1) */
  read(): { at: number; gate: number };
  go(index: number): void;
  by(cards: number): void;
}

const smooth = THREE.MathUtils.smoothstep;

/** Points for one card in pixels from its centre: the rounded outline, and the words filling the upper part. */
function cardPoints(words: string, w: number, h: number, n: number, family: string) {
  const pad = w < 500 ? 24 : 44, boxW = w - pad * 2, boxH = h * 0.62 - pad;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w); canvas.height = Math.round(h);
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  let size = w < 500 ? 50 : 88, lines: string[] = [];
  for (; size > 16; size -= 2) {
    g.font = `700 ${size}px ${family}`;
    lines = [""];
    for (const word of words.split(/\s+/)) {
      const next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
      if (g.measureText(next).width <= boxW) lines[lines.length - 1] = next; else lines.push(word);
    }
    if (lines.length * size * 1.08 <= boxH && lines.every((l) => g.measureText(l).width <= boxW)) break;
  }
  lines.forEach((l, i) => g.fillText(l, pad, pad + size * 0.86 + i * size * 1.08));
  const data = g.getImageData(0, 0, canvas.width, canvas.height).data, ink: number[] = [];
  for (let i = 0; i < canvas.width * canvas.height; i++) if (data[i * 4 + 3] > 120) ink.push(i);

  const out = new Float32Array(n * 3), edge = Math.round(n * 0.12), r = 22, sw = w - 2 * r, sh = h - 2 * r, arc = (Math.PI / 2) * r, round = 2 * (sw + sh) + 4 * arc;
  for (let i = 0; i < n; i++) {
    let x: number, y: number;
    if (i < edge || !ink.length) {
      // walk the outline: a side, then the corner after it, four times
      let d = Math.random() * round, side = 0;
      while (side < 3 && d > (side % 2 ? sh : sw) + arc) { d -= (side % 2 ? sh : sw) + arc; side++; }
      const len = side % 2 ? sh : sw, half = side % 2 ? w / 2 : h / 2, a = Math.max(0, d - len) / r;
      const along = Math.min(d, len) - len / 2 + Math.sin(a) * r, out2 = half - r + Math.cos(a) * r;
      [x, y] = side === 0 ? [along, out2] : side === 1 ? [out2, -along] : side === 2 ? [-along, -out2] : [-out2, along];
      x += Math.random() - 0.5; y += Math.random() - 0.5;
    } else {
      // spread evenly through the letters, not at random, so they read as solid
      const p = ink[Math.min(ink.length - 1, (((i - edge + Math.random()) / (n - edge)) * ink.length) | 0)];
      x = (p % canvas.width) + Math.random() - w / 2; y = h / 2 - Math.floor(p / canvas.width) - Math.random();
    }
    out.set([x, y, (Math.random() - 0.5) * 3], i * 3);
  }
  return out;
}

function createRow(view: HTMLElement, items: HTMLElement[], cards: CustomerCard[], read: (dt: number) => { at: number; gate: number }) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = innerWidth < 820 ? 8000 : 17000, dpr = Math.min(2, devicePixelRatio || 1);
  const family = getComputedStyle(document.body).fontFamily;
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
  renderer.setPixelRatio(dpr);
  const canvas = renderer.domElement;
  canvas.className = "dot-cards__canvas";
  canvas.setAttribute("aria-hidden", "true");
  view.prepend(canvas);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 10, 6000);

  const shared = { uTime: { value: 0 }, uDpr: { value: dpr }, uInk: { value: new THREE.Color() }, uHot: { value: new THREE.Color() }, uMouse: { value: new THREE.Vector2(1e5, 1e5) } };
  const clouds = cards.map(() => {
    const geo = new THREE.BufferGeometry(), rnd = new Float32Array(N);
    for (let i = 0; i < N; i++) rnd[i] = Math.random();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute("aFrom", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute("aR", new THREE.BufferAttribute(rnd, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false,
      uniforms: { ...shared, uMix: { value: 0 }, uX: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec3 aFrom; attribute float aR;
        uniform float uMix, uX, uTime, uDpr; uniform vec2 uMouse;
        varying float vA, vHeat;
        void main() {
          float m = clamp((uMix - aR * 0.4) / 0.6, 0.0, 1.0);
          m = m * m * (3.0 - 2.0 * m);
          vec3 p = mix(aFrom, position, m);
          float air = sin(m * 3.14159), tw = m * 8.0 + aR * 6.2832;
          p += vec3(cos(tw), sin(tw), sin(tw * 0.7)) * air * (20.0 + aR * 70.0);
          p.xy += vec2(sin(uTime * 0.7 + aR * 20.0), cos(uTime * 0.6 + aR * 13.0)) * 0.6;
          p.x += uX;
          // the cursor parts the dots
          vec2 away = p.xy - uMouse;
          float near = smoothstep(80.0, 0.0, length(away));
          p.xy += normalize(away + 0.01) * near * near * 26.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = uDpr * (1.7 + aR * 0.8 + air * 0.6);
          vHeat = air;
          vA = smoothstep(0.0, 0.35, m) * (0.88 + 0.12 * sin(uTime * 1.7 + aR * 60.0));
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uInk, uHot; varying float vA, vHeat;
        void main() {
          float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
          gl_FragColor = vec4(mix(uInk, uHot, vHeat * 0.9), smoothstep(0.5, 0.15, d) * vA);
          #include <colorspace_fragment>
        }`,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false; points.visible = false;
    scene.add(points);
    return { geo, mat, points, mix: 0 };
  });

  const size = { step: 1 };
  let shape = "", disposed = false, fontsIn = false;
  const layout = () => {
    const W = view.clientWidth, H = view.clientHeight;
    if (!W || !H) return;
    // the canvas reaches above and below the row (see site.css), so loose dots never meet an edge
    const tall = canvas.clientHeight || H;
    renderer.setSize(W, tall, false);
    camera.aspect = W / tall; camera.position.z = tall / 2 / Math.tan(THREE.MathUtils.degToRad(20)); // one unit is one pixel
    camera.updateProjectionMatrix();
    const w = Math.round(Math.min(W * 0.86, 820)), h = Math.round(Math.min(H - 16, 440));
    size.step = w + Math.min(48, W * 0.05);
    view.style.setProperty("--card-w", `${w}px`); view.style.setProperty("--card-h", `${h}px`);
    if (!fontsIn || shape === `${w}x${h}`) return;
    shape = `${w}x${h}`;
    clouds.forEach((c, i) => {
      const from = c.geo.attributes.aFrom as THREE.BufferAttribute, to = c.geo.attributes.position as THREE.BufferAttribute;
      for (let j = 0; j < N; j++) from.setXYZ(j, (Math.random() - 0.5) * w * 2.4, (Math.random() - 0.5) * H * 1.3, (Math.random() - 0.7) * 500);
      (to.array as Float32Array).set(cardPoints(cards[i].words, w, h, N, family));
      from.needsUpdate = to.needsUpdate = true;
    });
  };
  const theme = () => {
    const day = document.documentElement.dataset.theme === "day";
    shared.uInk.value.set(day ? 0x1d1a15 : 0xf2f2f7); shared.uHot.value.set(day ? 0xf0501a : 0xff5b1f);
  };
  theme();
  const themeWatch = new MutationObserver(theme);
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const ro = new ResizeObserver(layout);
  ro.observe(view); layout();
  void document.fonts.ready.then(() => { fontsIn = true; if (!disposed) layout(); });

  const mouse = (e: PointerEvent) => {
    const b = view.getBoundingClientRect();
    if (e.pointerType === "mouse") shared.uMouse.value.set(e.clientX - b.left - b.width / 2, b.height / 2 - (e.clientY - b.top));
  };
  const gone = () => shared.uMouse.value.set(1e5, 1e5);
  view.addEventListener("pointermove", mouse, { passive: true }); view.addEventListener("pointerleave", gone);

  let raf = 0, last = 0, onScreen = false, drawn = false;
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!still) shared.uTime.value += dt;
    const { at, gate } = read(dt);
    let any = false;
    clouds.forEach((c, i) => {
      const goal = fontsIn ? gate * (1 - smooth(Math.abs(i - at), 0.8, 1.7)) : 0;
      c.mix += (goal - c.mix) * (still ? 1 : Math.min(1, dt * 3.2));
      const x = (i - at) * size.step;
      c.mat.uniforms.uMix.value = c.mix; c.mat.uniforms.uX.value = x;
      c.points.visible = c.mix > 0.01; any ||= c.points.visible;
      items[i].style.transform = `translate(-50%, -50%) translateX(${x}px)`;
      items[i].style.setProperty("--on", String(smooth(c.mix, 0.7, 0.95)));
    });
    if (any || drawn) renderer.render(scene, camera);
    drawn = any;
    raf = onScreen ? requestAnimationFrame(frame) : 0;
  };
  const io = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  });
  io.observe(view);

  return {
    size,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); themeWatch.disconnect();
      view.removeEventListener("pointermove", mouse); view.removeEventListener("pointerleave", gone);
      clouds.forEach((c) => { c.geo.dispose(); c.mat.dispose(); });
      renderer.dispose(); canvas.remove();
    },
  };
}

export function DotCards({ cards, head, pinned, className = "" }: { cards: CustomerCard[]; head: ReactNode; pinned?: Pinned; className?: string }) {
  const view = useRef<HTMLDivElement>(null), list = useRef<HTMLOListElement>(null);
  const own = useRef({ at: 0, goal: 0 });
  const pin = useRef(pinned);
  pin.current = pinned;
  const last = cards.length - 1;

  const where = () => (pin.current ? pin.current.read().at : own.current.goal);
  const go = (i: number) => { const to = Math.min(last, Math.max(0, i)); if (pin.current) pin.current.go(to); else own.current.goal = to; };
  const by = (n: number) => { if (pin.current) pin.current.by(n); else own.current.goal = Math.min(last, Math.max(0, own.current.goal + n)); };
  const act = useRef({ go, by, where });
  act.current = { go, by, where };

  useEffect(() => {
    const el = view.current, ol = list.current;
    if (!el || !ol) return;
    let row: ReturnType<typeof createRow>;
    let seen = false;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.35 });
    const eased = own.current;
    try {
      row = createRow(el, [...ol.children] as HTMLElement[], cards, (dt) => {
        const goal = pin.current ? pin.current.read() : { at: eased.goal, gate: seen ? 1 : 0 };
        eased.at += (goal.at - eased.at) * Math.min(1, dt * 9);
        return { at: eased.at, gate: goal.gate };
      });
    } catch {
      el.classList.add("is-plain"); // no WebGL: an ordinary sideways-scrolling list
      return;
    }
    io.observe(el);

    /* swipe and sideways scroll */
    let held: { x: number; y: number; id: number; moving: boolean; speed: number } | null = null, settle: ReturnType<typeof setTimeout> | undefined;
    const down = (e: PointerEvent) => { if (e.button === 0) held = { x: e.clientX, y: e.clientY, id: e.pointerId, moving: false, speed: 0 }; };
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const dx = e.clientX - held.x;
      if (!held.moving) { if (Math.abs(dx) < 7) return; held.moving = true; el.setPointerCapture(e.pointerId); }
      held.x = e.clientX; held.speed = held.speed * 0.6 + dx * 0.4;
      act.current.by(-dx / row.size.step);
    };
    const up = () => {
      if (held?.moving) act.current.go(Math.round(act.current.where() - Math.max(-0.5, Math.min(0.5, held.speed / 24))));
      held = null;
    };
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      act.current.by(e.deltaX / row.size.step);
      clearTimeout(settle);
      settle = setTimeout(() => act.current.go(Math.round(act.current.where())), 160);
    };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      clearTimeout(settle); io.disconnect(); row.dispose();
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
    };
  }, [cards]);

  return (
    <div className={`dot-cards ${className}`}>
      <div className="wrap rest flex flex-wrap items-end justify-between gap-5">
        {head}
        <div className="flex gap-2">
          <button type="button" className="dot-cards__arrow" aria-label="Previous customer" onClick={() => go(Math.round(where()) - 1)}><ArrowLeft size={18} aria-hidden="true" /></button>
          <button type="button" className="dot-cards__arrow" aria-label="Next customer" onClick={() => go(Math.round(where()) + 1)}><ArrowRight size={18} aria-hidden="true" /></button>
        </div>
      </div>
      <div ref={view} className="dot-cards__view">
        <ol ref={list}>
          {cards.map((c, i) => (
            <li key={c.id} onFocus={() => go(i)}>
              <p className="dot-cards__words">{c.words}</p>
              <div className="dot-cards__foot">
                {c.rating && <Stars value={c.rating} />}
                {c.by && <p className="font-medium text-ink">{c.by}</p>}
                {c.detail && <p className="line-clamp-3 max-w-[58ch] text-[15px] leading-relaxed text-muted">{c.detail}</p>}
                {c.action && <Link href={c.action.href} draggable={false} className="btn btn-primary w-fit">{c.action.label}</Link>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
