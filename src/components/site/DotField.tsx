"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { stars } from "@/components/landing/shapes";
import { buildShape, isShape, type ShapeKey } from "./dotShapes";

/** Same stairwell as the landing: a third of a turn and one storey down for each page you move to. */
const TURN = (2 * Math.PI) / 3;
const DROP = 4.9;
const CAM_R = 6;

type Stage = { el: HTMLElement; key: ShapeKey; cy: number; w: number; h: number; cx: number };

/**
 * The landing's journey, carried through every other page.
 *
 * Pages place empty stages down their length (<DotStage shape="gears" />). There is one cloud and it never leaves
 * the screen: it holds the shape of the chapter you are reading, on that chapter's side, and as you scroll on it
 * travels across the screen as a twisting ribbon and reforms beside the next chapter. The dotted treads and the stars keep passing as
 * you go down. Moving to another page takes the camera one more turn down the stairs; the dots gather into a ring
 * that travels with you, then land in the new page's first shape.
 *
 * One canvas over the content (it never takes a click and stays faint), kept alive by the layout across pages.
 * The landing runs its own full scene, so this is not drawn there.
 */
export function DotField() {
  const path = usePathname() ?? "/";
  const host = useRef<HTMLDivElement>(null);
  const goTo = useRef<() => void>(() => {});
  const onLanding = path === "/";
  const behindContent = path === "/quote" || path === "/cart" || path === "/shop" || path === "/contact" || path === "/feedback" || path === "/services/software" || path === "/services/ai-automation" || path === "/services/robotics-drones" || path === "/services/electronics-iot" || path === "/services/cad-product-design" || path === "/services/fabrication";

  useEffect(() => {
    const el = host.current;
    if (!el || onLanding) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = innerWidth < 820;
    const N = small ? 3200 : 7000;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "low-power" });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 90);
    const VIEW_H = 2 * CAM_R * Math.tan(THREE.MathUtils.degToRad(20));
    let cleanup = () => {};

    /* shapes, built once each */
    const cache = new Map<ShapeKey, Float32Array>();
    const pending = new Map<ShapeKey, Promise<Float32Array>>();
    let disposed = false;
    const get = (k: ShapeKey) => {
      if (!pending.has(k)) pending.set(k, buildShape(k, N).then((a) => {
        cache.set(k, a);
        if (still && !disposed) kick();
        return a;
      }));
      return pending.get(k)!;
    };
    const space = stars(N);

    /* the endless stairwell: treads and stars wrap around the camera, so the descent never runs out */
    const WRAP = 34;
    const fieldMat = (tread: boolean) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uCamY: { value: 0 }, uInk: { value: new THREE.Color(0xffffff) }, uGain: { value: tread ? 0.22 : 0.4 }, uSize: { value: (tread ? 7 : 9) * renderer.getPixelRatio() } },
      vertexShader: /* glsl */ `
        attribute vec3 aP; // tread: (radius, height, jitter) · star: (angle, radius, height)
        uniform float uCamY, uSize;
        const float PI = 3.14159265;
        void main() {
          float y = mod(aP.${tread ? "y" : "z"} - uCamY + ${(WRAP / 2).toFixed(1)}, ${WRAP.toFixed(1)}) - ${(WRAP / 2).toFixed(1)} + uCamY;
          vec3 p;
          ${tread
            ? `float st = floor(y / 0.16 + 0.5) * 0.16;
               float a = (-st / ${DROP.toFixed(2)}) * ${TURN.toFixed(5)} + PI + aP.z;
               p = vec3(sin(a) * aP.x, st, cos(a) * aP.x);`
            : `p = vec3(sin(aP.x) * aP.y, y, cos(aP.x) * aP.y);`}
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = uSize / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uInk; uniform float uGain;
        void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(uInk, smoothstep(0.5, 0.1, d) * uGain); }`,
    });
    const field = (count: number, tread: boolean) => {
      const a = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        if (tread) a.set([2.2 + Math.random() * 1.6, (Math.random() - 0.5) * WRAP, (Math.random() - 0.5) * 0.05], i * 3);
        else a.set([Math.random() * Math.PI * 2, 9 + Math.random() * 9, (Math.random() - 0.5) * WRAP], i * 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("aP", new THREE.BufferAttribute(a, 3));
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      const m = fieldMat(tread);
      const pts = new THREE.Points(g, m);
      pts.frustumCulled = false;
      scene.add(pts);
      return { g, m };
    };
    const treads = field(small ? 1400 : 3000, true);
    const starsF = field(small ? 700 : 1400, false);

    /* the cloud that takes each stage's shape */
    const geo = new THREE.BufferGeometry();
    const aA = new THREE.BufferAttribute(new Float32Array(space), 3);
    const aB = new THREE.BufferAttribute(new Float32Array(space), 3);
    const aR = new Float32Array(N);
    for (let i = 0; i < N; i++) aR[i] = Math.random();
    geo.setAttribute("position", aA);
    geo.setAttribute("aB", aB);
    geo.setAttribute("aR", new THREE.BufferAttribute(aR, 1));
    const uniforms = {
      uMix: { value: 0 }, uTime: { value: 0 }, uSize: { value: (small ? 13 : 12) * renderer.getPixelRatio() },
      uOffA: { value: new THREE.Vector3() }, uOffB: { value: new THREE.Vector3() }, uScA: { value: 1 }, uScB: { value: 1 },
      uPhiA: { value: 0 }, uPhiB: { value: 0 }, uRot: { value: 0 }, uFadeA: { value: 1 }, uFadeB: { value: 1 }, uEscort: { value: 0 },
      uInk: { value: new THREE.Color(0xf2f2f7) }, uGain: { value: 0.5 },
      uCamPos: { value: new THREE.Vector3() }, uCamRight: { value: new THREE.Vector3(1, 0, 0) }, uCamUp: { value: new THREE.Vector3(0, 1, 0) }, uCamFwd: { value: new THREE.Vector3(0, 0, -1) },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aB; attribute float aR;
        uniform float uMix, uTime, uSize, uScA, uScB, uPhiA, uPhiB, uRot, uFadeA, uFadeB, uEscort;
        uniform vec3 uOffA, uOffB, uCamPos, uCamRight, uCamUp, uCamFwd;
        varying float vA;
        const float PI = 3.14159265;
        vec3 rotY(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
        void main() {
          float m = clamp((uMix - aR * 0.35) / 0.65, 0.0, 1.0);
          m = m * m * (3.0 - 2.0 * m);
          vec3 A = rotY(rotY(position, uRot) * uScA, uPhiA) + uOffA;
          vec3 B = rotY(rotY(aB, uRot) * uScB, uPhiB) + uOffB;
          // between shapes the same dots travel across the screen as one twisting ribbon: out of the old shape,
          // forward toward you over the middle, and into the new one
          float k = 1.0 - m;
          vec3 S = (A + B) * 0.5 - uCamFwd * 1.6 + uCamUp * 0.25;
          vec3 p = k * k * A + 2.0 * k * m * S + m * m * B;
          vec3 dir = normalize(B - A + vec3(1e-4, 0.0, 0.0));
          vec3 n1 = normalize(cross(dir, uCamFwd) + vec3(0.0, 1e-4, 0.0));
          vec3 n2 = cross(dir, n1);
          float tw = m * 12.566 + aR * 6.2832;
          p += (n1 * cos(tw) + n2 * sin(tw)) * sin(m * PI) * (0.3 + aR * 0.9);
          // between pages: a ring that spins around the view and travels with the camera
          float th = aR * 6.2832 * 3.0 + uTime * (1.2 + fract(aR * 5.0) * 1.4);
          float rho = 1.1 + fract(aR * 7.0) * 2.4;
          float dep = 2.2 + fract(aR * 13.0) * 4.5;
          vec3 escort = uCamPos + uCamRight * cos(th) * rho * 1.3 + uCamUp * sin(th) * rho * 0.8 + uCamFwd * dep;
          p = mix(p, escort, pow(sin(m * PI), 1.4) * 0.92 * uEscort);
          p += vec3(sin(uTime * 0.7 + aR * 20.0), cos(uTime * 0.6 + aR * 13.0), 0.0) * 0.006;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = uSize * (0.55 + aR * 0.9) / -mv.z;
          gl_Position = projectionMatrix * mv;
          // a page with no stage lets its dots thin out to a few drifting stars
          float keep = step(aR, 0.12);
          vA = ((0.5 + 0.5 * sin(uTime * 1.7 + aR * 60.0)) * 0.55 + 0.35) * mix(mix(1.0, keep, uFadeA), mix(1.0, keep, uFadeB), m);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uInk; uniform float uGain;
        varying float vA;
        void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(uInk, smoothstep(0.5, 0.1, d) * vA * uGain); }`,
    });
    const cloud = new THREE.Points(geo, mat);
    cloud.frustumCulled = false;
    scene.add(cloud);

    /* theme */
    const applyTheme = () => {
      const day = document.documentElement.dataset.theme === "day";
      const ink = day ? 0x1d1a15 : 0xf2f2f7;
      uniforms.uInk.value.set(ink);
      uniforms.uGain.value = day ? 0.42 : 0.55;
      mat.blending = day ? THREE.NormalBlending : THREE.AdditiveBlending;
      mat.needsUpdate = true;
      for (const f of [treads, starsF]) {
        f.m.uniforms.uInk.value.set(ink);
        f.m.blending = day ? THREE.NormalBlending : THREE.AdditiveBlending;
        f.m.needsUpdate = true;
      }
      treads.m.uniforms.uGain.value = day ? 0.16 : 0.22;
      starsF.m.uniforms.uGain.value = day ? 0.26 : 0.4;
    };
    applyTheme();
    const themeWatch = new MutationObserver(applyTheme);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    /* the page's stages, measured in page coordinates */
    let stages: Stage[] = [];
    const measure = () => {
      const sy = scrollY;
      stages = [...document.querySelectorAll<HTMLElement>("main [data-dot-stage]")]
        .filter((s) => isShape(s.dataset.dotStage) && s.offsetParent !== null)
        .map((s) => {
          const r = s.getBoundingClientRect();
          return { el: s, key: s.dataset.dotStage as ShapeKey, cy: r.top + sy + r.height / 2, cx: r.left + r.width / 2, w: r.width, h: r.height };
        })
        .sort((a, b) => a.cy - b.cy);
      stages.forEach((s) => void get(s.key));
    };

    /* camera and placement */
    let base = { a: 0, y: 0 };
    let camA = 0, camY = 0;
    const k = () => VIEW_H / Math.max(1, el.clientHeight);
    /** where a stage's shape stands in the world: on its stage, facing the camera */
    const placeOf = (s: Stage | null, b = base) => {
      const W = el.clientWidth, H = el.clientHeight, kk = k();
      if (!s) return { c: new THREE.Vector3(0, b.y - (scrollY * kk), 0), s: 1, a: b.a };
      const right = new THREE.Vector3(Math.cos(b.a), 0, -Math.sin(b.a));
      // the stage's place on screen, held inside the middle band so the cloud never leaves the view
      const screenY = THREE.MathUtils.clamp(s.cy - scrollY, H * 0.32, H * 0.68);
      const c = new THREE.Vector3(0, b.y - (scrollY + screenY - H / 2) * kk, 0).addScaledVector(right, (s.cx - W / 2) * kk);
      const sc = Math.min((s.w * 0.92 * kk) / 5.6, (s.h * 0.9 * kk) / 3.1);
      return { c, s: sc, a: b.a };
    };

    /* which two stages the dots are between, for the middle of the screen */
    const segment = () => {
      const v = scrollY + el.clientHeight / 2;
      if (stages.length === 0) return { i: -1, j: -1, f: 0 };
      if (stages.length === 1 || v <= stages[0].cy) return { i: 0, j: 0, f: 0 };
      for (let i = 0; i < stages.length - 1; i++) {
        if (v < stages[i + 1].cy) return { i, j: i + 1, f: (v - stages[i].cy) / (stages[i + 1].cy - stages[i].cy) };
      }
      const L = stages.length - 1;
      return { i: L, j: L, f: 0 };
    };

    /* travel between pages */
    let travel = 1;
    let shownA = "", shownB = "";
    const setPair = (keyA: string, arrA: Float32Array, keyB: string, arrB: Float32Array) => {
      if (keyA !== shownA) { (aA.array as Float32Array).set(arrA); aA.needsUpdate = true; shownA = keyA; }
      if (keyB !== shownB) { (aB.array as Float32Array).set(arrB); aB.needsUpdate = true; shownB = keyB; }
    };
    let lastMix = 0;

    goTo.current = () => {
      // freeze what is on screen now as the start of the trip
      const dominantB = lastMix >= 0.5;
      (aA.array as Float32Array).set((dominantB ? aB.array : aA.array) as Float32Array);
      aA.needsUpdate = true;
      shownA = "travel-start";
      if (dominantB) {
        uniforms.uOffA.value.copy(uniforms.uOffB.value); uniforms.uScA.value = uniforms.uScB.value;
        uniforms.uPhiA.value = uniforms.uPhiB.value; uniforms.uFadeA.value = uniforms.uFadeB.value;
      }
      // one more turn down the stairs, from wherever the camera is now
      base = { a: Math.max(base.a, camA) + TURN, y: Math.min(base.y, camY) - DROP };
      travel = still ? 1 : 0;
      measure();
      if (still) kick();
      setTimeout(measure, 120);
      setTimeout(measure, 700);
    };

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      measure();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    void get("network");

    let raf = 0, last = performance.now(), t = 0, visible = !document.hidden, remeasure = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; t += dt;
      uniforms.uTime.value = t;
      uniforms.uRot.value = Math.sin(t * 0.3) * 0.22;
      remeasure += dt;
      if (remeasure > 0.6) { remeasure = 0; measure(); }

      const seg = segment();
      const sA = seg.i >= 0 ? stages[seg.i] : null, sB = seg.j >= 0 ? stages[seg.j] : null;
      const kA: ShapeKey = sA ? sA.key : "network", kB: ShapeKey = sB ? sB.key : "network";

      if (travel < 1) {
        // the trip: from the frozen old shape to this page's current stage, with the ring
        travel = Math.min(1, travel + dt / 2.4);
        const target = cache.get(kA);
        if (target) setPair("travel-start", aA.array as Float32Array, "page:" + kA, target);
        const p = placeOf(sA);
        uniforms.uOffB.value.copy(p.c); uniforms.uScB.value = p.s; uniforms.uPhiB.value = p.a;
        uniforms.uFadeB.value = sA ? 0 : 1;
        uniforms.uMix.value = target ? travel : 0;
        uniforms.uEscort.value = 1;
        lastMix = uniforms.uMix.value;
        if (travel >= 1) { shownA = ""; shownB = ""; }
      } else {
        // scrolling: between two stages, holding each shape while its stage is near the middle
        const ta = cache.get(kA), tb = cache.get(kB);
        if (ta && tb) setPair("page:" + kA + seg.i, ta, "page:" + kB + seg.j, tb);
        const pa = placeOf(sA), pb = placeOf(sB);
        uniforms.uOffA.value.copy(pa.c); uniforms.uScA.value = pa.s; uniforms.uPhiA.value = pa.a; uniforms.uFadeA.value = sA ? 0 : 1;
        uniforms.uOffB.value.copy(pb.c); uniforms.uScB.value = pb.s; uniforms.uPhiB.value = pb.a; uniforms.uFadeB.value = sB ? 0 : 1;
        const m = seg.i === seg.j ? 0 : THREE.MathUtils.smoothstep(seg.f, 0.28, 0.72);
        uniforms.uMix.value = m;
        uniforms.uEscort.value = 0;
        lastMix = m;
      }

      // the camera: down the page exactly as the page scrolls, so each shape stays on its stage
      const goalA = base.a, goalY = base.y - scrollY * k();
      if (travel < 1) {
        const e = Math.min(1, dt * 2.4);
        camA += (goalA - camA) * e; camY += (goalY - camY) * e;
      } else { camA = goalA; camY = goalY; }
      camera.position.set(Math.sin(camA) * CAM_R, camY, Math.cos(camA) * CAM_R);
      camera.lookAt(0, camY, 0);
      const warp = travel < 1 ? Math.sin(travel * Math.PI) : 0;
      const fov = 40 + warp * 9;
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld();
      const e = camera.matrixWorld.elements;
      uniforms.uCamPos.value.copy(camera.position);
      uniforms.uCamRight.value.set(e[0], e[1], e[2]);
      uniforms.uCamUp.value.set(e[4], e[5], e[6]);
      uniforms.uCamFwd.value.set(-e[8], -e[9], -e[10]);
      treads.m.uniforms.uCamY.value = camY;
      starsF.m.uniforms.uCamY.value = camY;

      renderer.render(scene, camera);
      raf = visible && !still ? requestAnimationFrame(frame) : 0;
    };
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const onVis = () => { visible = !document.hidden; if (visible) kick(); };
    const onScrollStill = () => { if (still) kick(); };
    document.addEventListener("visibilitychange", onVis);
    addEventListener("scroll", onScrollStill, { passive: true });

    // arriving: scattered stars gather into the first stage
    uniforms.uOffA.value.set(0, 0, 0); uniforms.uScA.value = 1; uniforms.uFadeA.value = 1;
    shownA = "travel-start";
    travel = still ? 1 : 0;
    measure();
    setTimeout(measure, 300);
    kick();

    cleanup = () => {
      cancelAnimationFrame(raf); ro.disconnect(); themeWatch.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      removeEventListener("scroll", onScrollStill);
      [geo, treads.g, starsF.g].forEach((g) => g.dispose());
      [mat, treads.m, starsF.m].forEach((m) => m.dispose());
    };

    return () => {
      disposed = true;
      goTo.current = () => {};
      cleanup();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onLanding]);

  // every navigation between inner pages: travel to the new page
  const first = useRef(true);
  useEffect(() => {
    if (onLanding) return;
    if (first.current) { first.current = false; return; }
    goTo.current();
  }, [path, onLanding]);

  if (onLanding) return null;
  return <div ref={host} aria-hidden="true" className={`pointer-events-none fixed inset-0 ${behindContent ? "z-0" : "z-[30]"}`} />;
}
