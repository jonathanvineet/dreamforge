"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { CustomerCard } from "@/content/customers";
import { DotCards, type Pinned } from "@/components/site/DotCards";
import { Mark } from "@/components/site/ui";
import { anvil, circuit, code, hammer, logo, stars, vase } from "./shapes";

type Chapter = { key: string; title: string; body: string; links: { href: string; label: string; primary?: boolean; ext?: boolean }[] };

/** Which side each shape forms on (1 right, -1 left, 0 centre). The words take the other side. */
const SIDE = [1, -1, 1, -1, 1, 0, 0];
/** The chapter that holds still while the customers' cards pass sideways. */
const ROW = 5;
/** Screens of scroll each further card takes, and the pause before the first and after the last. */
const PER_CARD = 0.9, PAUSE = 0.15;
/** How far apart the shapes sit going down, in world units (a little more than one screen). */
const DROP = 4.9;
/** How far around the stairwell each step of the story turns. */
const TURN = (2 * Math.PI) / 3;
/** The camera's distance from the centre line. */
const CAM_R = 6;

/**
 * The landing is a walk down a spiral staircase you never see the middle of. Space gathers into the DF mark; as you
 * scroll, the camera circles the stairwell and sinks a turn at a time, and the cloud winds down around the same centre
 * line, a vortex that settles into the next thing we make: the anvil (a hammer strikes, sparks fly: the page's one
 * colour), a circuit board, a code editor, a printed vase, then our customers' cards passing sideways, and back into stars. Only the dotted treads of the stairs
 * show, curling around behind. Each shape stands on one side of the frame and its words on the other.
 */
export function ForgeStory({ chapters, customers }: { chapters: Chapter[]; customers: CustomerCard[] }) {
  const section = useRef<HTMLElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const [ch, setCh] = useState(0);
  const [ready, setReady] = useState(false);
  const [gl, setGl] = useState(true);
  const C = chapters.length;
  const cardsLast = customers.length - 1;
  const extra = cardsLast * PER_CARD + PAUSE * 2;

  /** Where the page's scroll puts the story: the chapter (fractional), and which card is in the middle. */
  const read = useCallback(() => {
    const r = section.current?.getBoundingClientRect();
    if (!r) return { chapter: 0, card: 0, unit: 1 };
    const unit = (r.height - innerHeight) / (C - 1 + extra), p = Math.max(0, Math.min(C - 1 + extra, -r.top / unit)); // unit: pixels per chapter
    return {
      unit, chapter: p <= ROW ? p : Math.max(ROW, p - extra),
      card: Math.max(0, Math.min(cardsLast, (p - ROW - PAUSE) / PER_CARD)),
    };
  }, [C, extra, cardsLast]);
  const row = useMemo<Pinned>(() => {
    const smooth = THREE.MathUtils.smoothstep;
    const topOf = (card: number) => scrollY + (section.current?.getBoundingClientRect().top ?? 0) + (ROW + PAUSE + card * PER_CARD) * read().unit;
    return {
      read: () => { const { chapter, card } = read(); return { at: card, gate: smooth(chapter, ROW - 0.5, ROW - 0.1) * (1 - smooth(chapter, ROW + 0.08, ROW + 0.45)) }; },
      go: (i) => scrollTo({ top: topOf(i), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }),
      by: (n) => scrollTo({ top: topOf(Math.max(0, Math.min(cardsLast, read().card + n))), behavior: "instant" }),
    };
  }, [read, cardsLast]);

  useEffect(() => {
    const host = canvasHost.current, sec = section.current;
    if (!host || !sec) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = innerWidth < 820;
    const N = small ? 7000 : 15000;
    let disposed = false;
    let cleanup = () => {};

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
    } catch {
      setGl(false); setReady(true);
      return;
    }
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 90);
    const VIEW_H = 2 * CAM_R * Math.tan(THREE.MathUtils.degToRad(20));
    /** the camera's angle around the centre line at chapter i: one more turn of the staircase each time */
    const phi = (i: number) => i * TURN;
    const placeCamera = (a: number, y: number, jitter = 0) => {
      camera.position.set(Math.sin(a) * CAM_R + Math.cos(a) * jitter, y, Math.cos(a) * CAM_R - Math.sin(a) * jitter);
      camera.lookAt(0, y, 0);
    };
    placeCamera(0, 0);

    (async () => {
      const space = stars(N);
      const mark = await logo(N);
      if (disposed) return;
      const forge = anvil(N);
      const SHAPES = [mark, forge.points, circuit(N), code(N), vase(N), stars(N), stars(N)];
      const SWAY = [0.14, 0.6, 0.18, 0.18, 1.0, 0.06, 0.06];

      /* where each shape stands: on its own turn of the staircase, facing the camera, set to one side */
      const lay = SHAPES.map(() => ({ c: new THREE.Vector3(), s: 1, a: 0 }));
      const layout = () => {
        const W = host.clientWidth, H = host.clientHeight;
        const k = VIEW_H / H;
        const phone = W < 820;
        const usable = Math.min(W, 1400);
        SHAPES.forEach((_, i) => {
          const a = phi(i), y = -i * DROP;
          const right = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
          if (i >= ROW) { lay[i] = { c: new THREE.Vector3(0, y, 0), s: 1, a }; return; }
          if (phone) {
            lay[i] = { c: new THREE.Vector3(0, y + VIEW_H * 0.17, 0), s: Math.min((W * 0.88 * k) / 5.6, (VIEW_H * 0.4) / 3.1), a };
          } else {
            lay[i] = { c: new THREE.Vector3(0, y, 0).addScaledVector(right, SIDE[i] * (usable / 4) * k), s: Math.min((usable * 0.5 * 0.86 * k) / 5.6, (VIEW_H * 0.6) / 3.1), a };
          }
        });
      };

      /* the cloud */
      const geo = new THREE.BufferGeometry();
      const aA = new THREE.BufferAttribute(new Float32Array(space), 3);
      const aB = new THREE.BufferAttribute(new Float32Array(mark), 3);
      const aR = new Float32Array(N);
      for (let i = 0; i < N; i++) aR[i] = Math.random();
      geo.setAttribute("position", aA);
      geo.setAttribute("aB", aB);
      geo.setAttribute("aR", new THREE.BufferAttribute(aR, 1));
      const uniforms = {
        uMix: { value: 0 }, uTime: { value: 0 }, uSize: { value: (small ? 15 : 13) * renderer.getPixelRatio() },
        uRot: { value: 0 }, uTilt: { value: 0 }, uSpiral: { value: 0 },
        uOffA: { value: new THREE.Vector3() }, uOffB: { value: new THREE.Vector3() }, uScA: { value: 1 }, uScB: { value: 1 },
        uPhiA: { value: 0 }, uPhiB: { value: 0 }, uInk: { value: new THREE.Color(0xf2f2f7) }, uGain: { value: 0.8 },
        uMouse: { value: new THREE.Vector2(9, 9) }, uTan: { value: Math.tan(THREE.MathUtils.degToRad(20)) }, uAspect: { value: 1 },
      };
      const mat = new THREE.ShaderMaterial({
        uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute vec3 aB; attribute float aR;
          uniform float uMix, uTime, uSize, uRot, uTilt, uSpiral, uScA, uScB, uPhiA, uPhiB, uTan, uAspect;
          uniform vec3 uOffA, uOffB;
          uniform vec2 uMouse;
          varying float vA;
          const float PI = 3.14159265;
          vec3 rotY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
          vec3 turn(vec3 p) {
            p = rotY(p, uRot);
            float c2 = cos(uTilt), s2 = sin(uTilt);
            return vec3(p.x, c2 * p.y - s2 * p.z, s2 * p.y + c2 * p.z);
          }
          void main() {
            float m = clamp((uMix - aR * 0.35) / 0.65, 0.0, 1.0);
            m = m * m * (3.0 - 2.0 * m);
            vec3 A = rotY(turn(position) * uScA, uPhiA) + uOffA;
            vec3 B = rotY(turn(aB) * uScB, uPhiB) + uOffB;

            // the intro: a plain flight from space to the mark
            vec3 mid = (A + B) * 0.5 + vec3(sin(aR * 91.0), cos(aR * 57.0), sin(aR * 33.0)) * 0.8;
            float k = 1.0 - m;
            vec3 flight = k * k * A + 2.0 * k * m * mid + m * m * B;

            // the staircase: every point winds down around the centre line, the way the camera does,
            // swinging out wide mid-turn so the cloud becomes a vortex between shapes
            float angA = atan(A.x, A.z), angB = atan(B.x, B.z);
            float d = mod(angB - angA, 2.0 * PI);
            float ang = angA + d * m + sin(m * PI) * (aR - 0.5) * 0.9;
            float r = mix(length(A.xz), length(B.xz), m) + sin(m * PI) * (1.1 + aR * 1.4);
            float y = mix(A.y, B.y, m) + sin(m * PI) * (fract(aR * 13.0) - 0.5) * 1.2;
            vec3 spiral = vec3(sin(ang) * r, y, cos(ang) * r);

            vec3 p = mix(flight, spiral, uSpiral);
            p += vec3(sin(uTime * 0.7 + aR * 20.0), cos(uTime * 0.6 + aR * 13.0), 0.0) * 0.006;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            // the cursor parts the dots
            vec2 cur = vec2(uMouse.x * uTan * uAspect, uMouse.y * uTan) * -mv.z;
            vec2 away = mv.xy - cur;
            float near = smoothstep(0.75, 0.0, length(away));
            mv.xy += normalize(away + 1e-4) * near * near * 0.32;
            gl_PointSize = uSize * (0.55 + aR * 0.9) / -mv.z;
            gl_Position = projectionMatrix * mv;
            vA = (0.5 + 0.5 * sin(uTime * 1.7 + aR * 60.0)) * 0.55 + 0.35;
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uInk;
          uniform float uGain;
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            gl_FragColor = vec4(uInk, smoothstep(0.5, 0.1, d) * vA * uGain);
          }`,
      });
      const cloud = new THREE.Points(geo, mat);
      cloud.frustumCulled = false;
      scene.add(cloud);

      /* the staircase itself: only its dotted treads, curling around behind the shapes, no column */
      const depth = (C - 1) * DROP;
      const TN = small ? 2600 : 5200;
      const tPos = new Float32Array(TN * 3);
      const TREAD = 0.16; // one step's rise
      for (let i = 0; i < TN; i++) {
        const y = 3 - Math.random() * (depth + 6);
        const step = Math.round(y / TREAD) * TREAD;
        const a = (-step / DROP) * TURN + Math.PI + (Math.random() - 0.5) * 0.05;
        const r = 2.2 + Math.random() * 1.6;
        tPos.set([Math.sin(a) * r, step, Math.cos(a) * r], i * 3);
      }
      const tGeo = new THREE.BufferGeometry();
      tGeo.setAttribute("position", new THREE.BufferAttribute(tPos, 3));
      const tMat = new THREE.PointsMaterial({ size: 0.02, color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false });
      const treads = new THREE.Points(tGeo, tMat);
      treads.frustumCulled = false;
      scene.add(treads);

      /* the stars around the stairwell */
      const DN = small ? 900 : 1800;
      const dPos = new Float32Array(DN * 3);
      for (let i = 0; i < DN; i++) {
        const a = Math.random() * Math.PI * 2, r = 9 + Math.random() * 9;
        dPos.set([Math.sin(a) * r, 5 - Math.random() * (depth + 10), Math.cos(a) * r], i * 3);
      }
      const dGeo = new THREE.BufferGeometry();
      dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
      const dMat = new THREE.PointsMaterial({ size: 0.035, color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false });
      scene.add(new THREE.Points(dGeo, dMat));

      /* the anvil's rig: hammer and sparks share its place, turn and scale */
      const rig = new THREE.Group();
      const inner = new THREE.Group();
      rig.add(inner);
      scene.add(rig);
      const HN = small ? 900 : 1800;
      const hGeo = new THREE.BufferGeometry();
      hGeo.setAttribute("position", new THREE.BufferAttribute(hammer(HN), 3));
      const hMat = new THREE.PointsMaterial({ size: 0.022, color: 0xf3f3f1, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const pivot = new THREE.Group();
      pivot.position.set(forge.strike.x + 1.55, forge.strike.y, 0.05);
      pivot.add(new THREE.Points(hGeo, hMat));
      inner.add(pivot);

      const SN = 420;
      const sPos = new Float32Array(SN * 3), sVel = new Float32Array(SN * 3), sLife = new Float32Array(SN), sAlpha = new Float32Array(SN);
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
      sGeo.setAttribute("alpha", new THREE.BufferAttribute(sAlpha, 1));
      const sMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uSize: { value: 30 * renderer.getPixelRatio() } },
        vertexShader: `attribute float alpha; varying float vA; uniform float uSize;
          void main(){ vA = alpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = uSize * (0.3 + alpha) / -mv.z; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-0.5); if(d>0.5) discard;
          float g = smoothstep(0.5,0.0,d); gl_FragColor = vec4(mix(vec3(1.0,0.36,0.12), vec3(1.0,0.9,0.7), g*g), g*vA); }`,
      });
      const sparks = new THREE.Points(sGeo, sMat);
      sparks.frustumCulled = false;
      inner.add(sparks);
      let sCur = 0;
      const burst = (count: number) => {
        for (let i = 0; i < count; i++) {
          const j = sCur++ % SN;
          sPos[j * 3] = forge.strike.x; sPos[j * 3 + 1] = forge.strike.y + 0.02; sPos[j * 3 + 2] = 0.05;
          const a = Math.random() * Math.PI * 2, out = 0.8 + Math.random() * 3;
          sVel[j * 3] = Math.cos(a) * out; sVel[j * 3 + 1] = 1 + Math.random() * 3.2; sVel[j * 3 + 2] = Math.sin(a) * out;
          sLife[j] = 0.5 + Math.random() * 0.9;
        }
      };

      /* the rays when the mark first forms */
      const RN = 56;
      const rPos = new Float32Array(RN * 6);
      for (let i = 0; i < RN; i++) {
        const a = (i / RN) * Math.PI * 2 + Math.random() * 0.05, r0 = 1.7 + Math.random() * 0.4, r1 = r0 + 0.15 + Math.random() * 0.35;
        rPos.set([Math.cos(a) * r0, Math.sin(a) * r0 * 0.8, 0, Math.cos(a) * r1, Math.sin(a) * r1 * 0.8, 0], i * 6);
      }
      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute("position", new THREE.BufferAttribute(rPos, 3));
      const rMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
      const rays = new THREE.LineSegments(rGeo, rMat);
      scene.add(rays);
      let rayT = -1;

      /* night: light dots glowing on black. day: graphite dots printed on paper (additive light vanishes on cream) */
      const glow = { cloud: 0.8, treads: 0.22, stars: 0.4 };
      const applyTheme = () => {
        const day = document.documentElement.dataset.theme === "day";
        const blend = day ? THREE.NormalBlending : THREE.AdditiveBlending;
        uniforms.uInk.value.set(day ? 0x1d1a15 : 0xf2f2f7);
        glow.cloud = day ? 0.62 : 0.8;
        tMat.color.set(day ? 0x1d1a15 : 0xffffff); glow.treads = day ? 0.18 : 0.22;
        dMat.color.set(day ? 0x1d1a15 : 0xffffff); glow.stars = day ? 0.28 : 0.4;
        hMat.color.set(day ? 0x1d1a15 : 0xf3f3f1);
        rMat.color.set(day ? 0x1d1a15 : 0xffffff);
        for (const m of [mat, hMat, sMat, rMat]) { m.blending = blend; m.needsUpdate = true; }
      };
      applyTheme();
      const themeWatch = new MutationObserver(applyTheme);
      themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

      const resize = () => {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        uniforms.uAspect.value = w / h;
        layout();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(host);
      resize();

      let progress = 0, mx = 0, my = 0, shake = 0;
      const onScroll = () => {
        progress = read().chapter;
      };
      const onMove = (e: PointerEvent) => {
        mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
        const r = host.getBoundingClientRect();
        uniforms.uMouse.value.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
      };
      const onLeave = () => uniforms.uMouse.value.set(9, 9);
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      onScroll();

      let intro = still ? 1 : 0;
      let seg = -1;
      const setSeg = (i: number) => {
        if (i === seg) return;
        seg = i;
        (aA.array as Float32Array).set(SHAPES[i]);
        (aB.array as Float32Array).set(SHAPES[Math.min(i + 1, SHAPES.length - 1)]);
        aA.needsUpdate = aB.needsUpdate = true;
      };
      if (still) { setSeg(0); setReady(true); }

      let raf = 0, last = performance.now(), t = 0, prevCycle = 0, sway = SWAY[0], rot = 0, tilt = 0, visible = true;
      let camA = 0, camY = 0;
      const frame = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now; t += dt;
        uniforms.uTime.value = t;

        let goalA: number, goalY: number;
        if (intro < 1) {
          intro = Math.min(1, intro + dt / 2.6);
          uniforms.uMix.value = intro;
          uniforms.uSpiral.value = 0;
          uniforms.uOffA.value.set(0, 0, 0); uniforms.uScA.value = 1; uniforms.uPhiA.value = 0;
          uniforms.uOffB.value.copy(lay[0].c); uniforms.uScB.value = lay[0].s; uniforms.uPhiB.value = lay[0].a;
          goalA = 0; goalY = 0;
          if (intro >= 1) { rayT = 0; setReady(true); }
        } else {
          const s = Math.min(C - 2, Math.floor(progress));
          setSeg(s);
          const m = THREE.MathUtils.smoothstep(progress - s, 0.1, 0.9);
          uniforms.uMix.value = m;
          uniforms.uSpiral.value = 1;
          const A = lay[s], B = lay[s + 1];
          uniforms.uOffA.value.copy(A.c); uniforms.uScA.value = A.s; uniforms.uPhiA.value = A.a;
          uniforms.uOffB.value.copy(B.c); uniforms.uScB.value = B.s; uniforms.uPhiB.value = B.a;
          goalA = THREE.MathUtils.lerp(phi(s), phi(s + 1), m);
          goalY = THREE.MathUtils.lerp(-s * DROP, -(s + 1) * DROP, m);
        }
        // walk the stairs: around and down together
        const ease = Math.min(1, dt * 6);
        camA += (goalA - camA) * ease;
        camY += (goalY - camY) * ease;
        shake *= Math.pow(0.002, dt);
        placeCamera(camA, camY, (Math.random() - 0.5) * shake);

        const near = Math.min(Math.round(progress), SWAY.length - 1);
        sway += ((intro < 1 ? SWAY[0] : SWAY[near]) - sway) * Math.min(1, dt * 1.5);
        rot += (Math.sin(t * 0.32) * sway + mx * 0.35 - rot) * Math.min(1, dt * 3);
        tilt += (my * 0.16 + (near === 1 ? 0.12 : 0) - tilt) * Math.min(1, dt * 3);
        uniforms.uRot.value = rot;
        uniforms.uTilt.value = tilt;

        if (rayT >= 0) {
          rayT += dt;
          const k = rayT / 1.1;
          rays.position.copy(lay[0].c);
          rays.rotation.y = lay[0].a;
          rays.scale.setScalar(lay[0].s * (1 + k * 0.9));
          rMat.opacity = Math.max(0, 0.9 * (1 - k));
          if (k >= 1) { rayT = -1; rMat.opacity = 0; }
        }

        // behind the customers' cards everything else goes quiet, so their words are what you read
        const cards = intro < 1 ? 0 : THREE.MathUtils.smoothstep(progress, ROW - 0.5, ROW - 0.05) * (1 - THREE.MathUtils.smoothstep(progress, ROW + 0.1, ROW + 0.5));
        uniforms.uGain.value = glow.cloud * (1 - cards * 0.94);
        tMat.opacity = glow.treads * (1 - cards * 0.8);
        dMat.opacity = glow.stars * (1 - cards * 0.75);

        rig.position.copy(lay[1].c);
        rig.rotation.y = lay[1].a;
        inner.rotation.set(tilt, rot, 0);
        inner.scale.setScalar(lay[1].s);
        const atAnvil = intro >= 1 ? Math.max(0, 1 - Math.abs(progress - 1) * 1.8) : 0;
        hMat.opacity = atAnvil * 0.9;
        if (atAnvil > 0.02 && !still) {
          const P = 2.4, c = t % P;
          let a: number;
          if (c < 1.35) a = THREE.MathUtils.lerp(-0.12, -1.2, 1 - Math.pow(1 - c / 1.35, 3));
          else if (c < 1.55) a = THREE.MathUtils.lerp(-1.2, 0, Math.pow((c - 1.35) / 0.2, 3));
          else a = THREE.MathUtils.lerp(0, -0.12, 1 - Math.pow(1 - Math.min(1, (c - 1.55) / 0.85), 3));
          pivot.rotation.z = a;
          if (prevCycle < 1.55 && c >= 1.55 && atAnvil > 0.6) { burst(110); shake = 0.05; sec.classList.remove("struck"); void sec.offsetWidth; sec.classList.add("struck"); }
          prevCycle = c;
        } else {
          pivot.rotation.z = -0.4;
        }
        for (let i = 0; i < SN; i++) {
          if (sLife[i] <= 0) { sAlpha[i] = 0; continue; }
          sLife[i] -= dt;
          sVel[i * 3 + 1] -= 7 * dt;
          sPos[i * 3] += sVel[i * 3] * dt; sPos[i * 3 + 1] += sVel[i * 3 + 1] * dt; sPos[i * 3 + 2] += sVel[i * 3 + 2] * dt;
          sAlpha[i] = Math.min(1, sLife[i] * 1.8);
        }
        sGeo.attributes.position.needsUpdate = true;
        sGeo.attributes.alpha.needsUpdate = true;

        renderer.render(scene, camera);
        raf = visible ? requestAnimationFrame(frame) : 0;
      };
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      });
      io.observe(sec);
      raf = requestAnimationFrame(frame);

      cleanup = () => {
        cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); themeWatch.disconnect();
        removeEventListener("scroll", onScroll); removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
        [geo, tGeo, dGeo, hGeo, sGeo, rGeo].forEach((g) => g.dispose());
        [mat, tMat, dMat, hMat, sMat, rMat].forEach((m) => m.dispose());
      };
    })().catch(() => { setGl(false); setReady(true); });

    return () => {
      disposed = true;
      cleanup();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [C, read]);

  /* which words are showing */
  useEffect(() => {
    const sec = section.current;
    if (!sec) return;
    const on = () => setCh(Math.round(read().chapter));
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, [read]);
  useEffect(() => {
    section.current?.querySelectorAll<HTMLElement>("[data-ch]").forEach((el) => el.toggleAttribute("inert", Number(el.dataset.ch) !== ch));
  }, [ch]);

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <section ref={section} className="forge relative bg-ground" style={{ height: `${(C + extra) * 100}svh` }} aria-label="What DreamForge builds">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div ref={canvasHost} className="absolute inset-0" aria-hidden="true" />
        {!gl && (
          <div className="absolute inset-y-0 right-[12%] grid place-items-center text-ink/90 max-md:inset-x-0 max-md:bottom-[45%]" aria-hidden="true"><Mark size={120} /></div>
        )}

        <div className="pointer-events-none absolute inset-3 md:inset-5" aria-hidden="true">
          <span className="hud-c tl" /><span className="hud-c tr" /><span className="hud-c bl" /><span className="hud-c br" />
        </div>

        {/* the descent gauge on the right edge: how far down the forge you are */}
        <div className={`pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 flex-col items-end gap-3 font-mono text-[10px] text-faint transition-opacity duration-500 md:right-5 md:flex ${ch === ROW ? "opacity-0" : ""}`} aria-hidden="true">
          {chapters.map((c, i) => (
            <span key={c.key} className="flex items-center gap-2">
              <span className={`transition-opacity duration-500 ${i === ch ? "opacity-100" : "opacity-0"}`}>{c.key}</span>
              <span className={`h-px transition-all duration-500 ${i === ch ? "w-6 bg-ink" : "w-3 bg-fg/25"}`} />
            </span>
          ))}
        </div>

        {chapters.map((c, i) => {
          const Head = i === 0 ? "h1" : "h2";
          const on = i === ch && (i > 0 || ready);
          const side = SIDE[i];
          if (i === ROW) {
            return (
              <div key={c.key} data-ch={i} className={`forge-ch absolute inset-0 ${on ? "is-on" : ""}`}>
                <DotCards
                  cards={customers} pinned={row} className="is-pinned"
                  head={
                    <div className="grid gap-3">
                      <p className="flex items-center gap-3 font-mono text-[11px] text-faint"><span><span className="text-ink">{pad(i + 1)}</span> / {pad(C)}</span><span>{c.key}</span></p>
                      <Head className="h2">{c.title}</Head>
                    </div>
                  }
                />
              </div>
            );
          }
          // the words take the side the shape doesn't
          const place = side === 0 ? "md:col-span-8 md:col-start-3 md:justify-items-center md:text-center" : side > 0 ? "md:col-span-5 md:col-start-1" : "md:col-span-5 md:col-start-8";
          return (
            <div key={c.key} data-ch={i} className={`forge-ch absolute inset-0 ${on ? "is-on" : ""}`} style={{ ["--from" as string]: side > 0 ? "-28px" : side < 0 ? "28px" : "0px" }}>
              <div className="wrap grid h-full items-center md:grid-cols-12 max-md:items-end max-md:pb-8">
                <div className={`forge-copy grid gap-6 ${place}`}>
                  <p className={`rest flex items-center gap-3 border-t border-fg/15 pt-4 font-mono text-[11px] text-faint ${side === 0 ? "md:justify-center md:px-10" : ""}`}>
                    <span><span className="text-ink">{pad(i + 1)}</span> / {pad(C)}</span>
                    <span>{c.key}</span>
                  </p>
                  <Head className="forge-title text-[clamp(38px,4.8vw,76px)] font-semibold leading-[0.98] tracking-[-0.045em]" aria-label={c.title}>
                    {c.title.split(" ").map((w, j) => (
                      <span key={j} aria-hidden="true"><span className="q" style={{ ["--i" as string]: j }}>{w}</span>{" "}</span>
                    ))}
                  </Head>
                  <p className="rest max-w-[44ch] text-[clamp(16px,1.25vw,18px)] leading-relaxed text-muted">{c.body}</p>
                  <div className={`rest flex flex-wrap gap-2.5 ${side === 0 ? "md:justify-center" : ""}`}>
                    {c.links.map((l) =>
                      l.ext ? (
                        <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className={`btn ${l.primary ? "btn-primary" : "btn-ghost"}`}>{l.label}</a>
                      ) : (
                        <Link key={l.href} href={l.href} className={`btn ${l.primary ? "btn-primary" : "btn-ghost"}`}>{l.label}</Link>
                      ),
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
