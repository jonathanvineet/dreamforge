"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Mark } from "@/components/site/ui";
import { anvil, circuit, code, hammer, logo, stars, vase } from "./shapes";

type Chapter = { key: string; title: string; body: string; links: { href: string; label: string; primary?: boolean; ext?: boolean }[] };

/**
 * The landing is one scene, after the DreamForge intro: a cloud of points in deep space that gathers into the DF mark,
 * then, as you scroll, melts and re-forms into the anvil (a hammer swings, sparks fly: the page's only colour), a
 * circuit board, a code editor, a 3D-printed vase, and back into stars. The canvas is pinned; the words for each
 * shape sit at the frame's edges, never beside it.
 */
export function ForgeStory({ chapters }: { chapters: Chapter[] }) {
  const section = useRef<HTMLElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const typed = useRef<HTMLPreElement>(null);
  const [ch, setCh] = useState(0);
  const [ready, setReady] = useState(false);
  const [gl, setGl] = useState(true);
  const C = chapters.length;

  /* the scene */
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
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    camera.position.set(0, 0, 6);
    const group = new THREE.Group();
    scene.add(group);

    (async () => {
      const space = stars(N);
      const mark = await logo(N);
      if (disposed) return;
      const forge = anvil(N);
      const SHAPES = [mark, forge.points, circuit(N), code(N), vase(N), stars(N)];
      const SWAY = [0.16, 0.75, 0.2, 0.2, 1.1, 0.1];

      /* the morphing cloud */
      const geo = new THREE.BufferGeometry();
      const aA = new THREE.BufferAttribute(new Float32Array(space), 3);
      const aB = new THREE.BufferAttribute(new Float32Array(mark), 3);
      const aR = new Float32Array(N);
      for (let i = 0; i < N; i++) aR[i] = Math.random();
      geo.setAttribute("position", aA);
      geo.setAttribute("aB", aB);
      geo.setAttribute("aR", new THREE.BufferAttribute(aR, 1));
      const uniforms = { uMix: { value: 0 }, uTime: { value: 0 }, uSize: { value: (small ? 15 : 13) * renderer.getPixelRatio() } };
      const mat = new THREE.ShaderMaterial({
        uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute vec3 aB; attribute float aR;
          uniform float uMix, uTime, uSize;
          varying float vA;
          void main() {
            float m = clamp((uMix - aR * 0.35) / 0.65, 0.0, 1.0);
            m = m * m * (3.0 - 2.0 * m);
            vec3 p = mix(position, aB, m);
            float fly = sin(m * 3.14159);
            p += fly * vec3(sin(aR * 91.0 + uTime * 0.6), cos(aR * 57.0 + uTime * 0.5), sin(aR * 33.0)) * 0.9;
            p += vec3(sin(uTime * 0.7 + aR * 20.0), cos(uTime * 0.6 + aR * 13.0), 0.0) * 0.006;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = uSize * (0.55 + aR * 0.9) / -mv.z;
            gl_Position = projectionMatrix * mv;
            vA = (0.5 + 0.5 * sin(uTime * 1.7 + aR * 60.0)) * 0.55 + 0.35;
          }`,
        fragmentShader: /* glsl */ `
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            gl_FragColor = vec4(vec3(0.95, 0.95, 0.97), smoothstep(0.5, 0.1, d) * vA * 0.8);
          }`,
      });
      const cloud = new THREE.Points(geo, mat);
      cloud.frustumCulled = false;
      group.add(cloud);

      /* the hammer: its own cloud, only at the anvil */
      const HN = small ? 900 : 1800;
      const hGeo = new THREE.BufferGeometry();
      hGeo.setAttribute("position", new THREE.BufferAttribute(hammer(HN), 3));
      const hMat = new THREE.PointsMaterial({ size: 0.022, color: 0xf3f3f1, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const hCloud = new THREE.Points(hGeo, hMat);
      const pivot = new THREE.Group();
      pivot.position.set(forge.strike.x + 1.55, forge.strike.y, 0.05);
      pivot.add(hCloud);
      group.add(pivot);

      /* sparks: the one colour */
      const SN = 420;
      const sPos = new Float32Array(SN * 3), sVel = new Float32Array(SN * 3), sLife = new Float32Array(SN);
      const sAlpha = new Float32Array(SN);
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
      group.add(sparks);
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

      /* the burst of rays when the mark forms, as in the intro */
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
      group.add(rays);
      let rayT = -1;

      /* sizing: the shape fits itself into the space between the title and the panel, so words never sit on dots */
      const VIEW_H = 2 * 6 * Math.tan(THREE.MathUtils.degToRad(20));
      let fitScale = 0.7, fitY = 0, curScale = 0.7, curY = 0, fitAt = 0;
      const fit = () => {
        const hr = host.getBoundingClientRect(), vh = hr.height;
        if (!vh) return;
        const k = VIEW_H / vh;
        const pick = (attr: string) => sec.querySelector<HTMLElement>(`.forge-ch.is-on [${attr}]`) ?? sec.querySelector<HTMLElement>(`[data-ch="0"] [${attr}]`);
        const tEl = pick("data-fit-top"), bEl = pick("data-fit-bottom");
        const top = tEl ? tEl.getBoundingClientRect().bottom - hr.top + 20 : vh * 0.22;
        const bot = bEl ? bEl.getBoundingClientRect().top - hr.top - 20 : vh * 0.78;
        const band = Math.max(60, bot - top) * k;
        fitScale = Math.min(1, band / 3.1, (VIEW_H * camera.aspect * 0.9) / 5.6);
        fitY = (vh / 2 - (top + bot) / 2) * k;
      };
      const resize = () => {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        fit(); curScale = fitScale; curY = fitY;
      };
      const ro = new ResizeObserver(resize);
      ro.observe(host);
      resize();

      /* scroll and pointer */
      let progress = 0, mx = 0, my = 0;
      const onScroll = () => {
        const r = sec.getBoundingClientRect();
        const span = r.height - innerHeight;
        progress = Math.max(0, Math.min(1, -r.top / span)) * (C - 1);
      };
      const onMove = (e: PointerEvent) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; };
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("pointermove", onMove, { passive: true });
      onScroll();

      /* the intro: space gathers into the mark */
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

      let raf = 0, last = performance.now(), t = 0, prevCycle = 0, sway = SWAY[0], rotY = 0, rotX = 0, visible = true;
      const frame = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now; t += dt;
        uniforms.uTime.value = t;

        if (intro < 1) {
          intro = Math.min(1, intro + dt / 2.6);
          uniforms.uMix.value = intro;
          if (intro >= 1) { rayT = 0; setReady(true); }
        } else {
          const s = Math.min(C - 2, Math.floor(progress));
          setSeg(s);
          const f = progress - s;
          uniforms.uMix.value = THREE.MathUtils.smoothstep(f, 0.12, 0.88);
        }

        // rays
        if (rayT >= 0) {
          rayT += dt;
          const k = rayT / 1.1;
          rays.scale.setScalar(1 + k * 0.9);
          rMat.opacity = Math.max(0, 0.9 * (1 - k));
          if (k >= 1) { rayT = -1; rMat.opacity = 0; }
        }

        // the anvil chapter: hammer and sparks
        const atAnvil = intro >= 1 ? Math.max(0, 1 - Math.abs(progress - 1) * 1.8) : 0;
        hMat.opacity = atAnvil * 0.9;
        if (atAnvil > 0.02 && !still) {
          const P = 2.4, c = t % P;
          let a: number;
          if (c < 1.35) a = THREE.MathUtils.lerp(-0.12, -1.2, 1 - Math.pow(1 - c / 1.35, 3));
          else if (c < 1.55) a = THREE.MathUtils.lerp(-1.2, 0, Math.pow((c - 1.35) / 0.2, 3));
          else a = THREE.MathUtils.lerp(0, -0.12, 1 - Math.pow(1 - Math.min(1, (c - 1.55) / 0.85), 3));
          pivot.rotation.z = a;
          if (prevCycle < 1.55 && c >= 1.55 && atAnvil > 0.6) burst(110);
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

        // motion of the whole cloud
        const near = Math.round(progress);
        sway += ((intro < 1 ? SWAY[0] : SWAY[Math.min(near, SWAY.length - 1)]) - sway) * Math.min(1, dt * 1.5);
        rotY += (Math.sin(t * 0.32) * sway + mx * 0.35 - rotY) * Math.min(1, dt * 3);
        rotX += (my * 0.18 + (seg === 1 ? 0.12 : 0) - rotX) * Math.min(1, dt * 3);
        group.rotation.set(rotX, rotY, 0);
        if (t - fitAt > 0.25) { fit(); fitAt = t; }
        curScale += (fitScale - curScale) * Math.min(1, dt * 4);
        curY += (fitY - curY) * Math.min(1, dt * 4);
        group.scale.setScalar(curScale);
        group.position.y = curY;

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
        cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
        removeEventListener("scroll", onScroll); removeEventListener("pointermove", onMove);
        [geo, hGeo, sGeo, rGeo].forEach((g) => g.dispose());
        [mat, hMat, sMat, rMat].forEach((m) => m.dispose());
      };
    })().catch(() => { setGl(false); setReady(true); });

    return () => {
      disposed = true;
      cleanup();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [C]);

  /* which words are showing */
  useEffect(() => {
    const sec = section.current;
    if (!sec) return;
    const on = () => {
      const r = sec.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))) * (C - 1);
      setCh(Math.round(p));
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, [C]);
  useEffect(() => {
    section.current?.querySelectorAll<HTMLElement>("[data-ch]").forEach((el) => el.toggleAttribute("inert", Number(el.dataset.ch) !== ch));
  }, [ch]);

  /* the code the intro types in its corner */
  useEffect(() => {
    const el = typed.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const text = [
      'const forge = new Workshop("chennai");',
      "const brief = await listen(client);",
      "const design = sketch(brief, { cad: true });",
      "for (const part of design.parts) {",
      "  build(part); test(part, { until: \"passed\" });",
      "}",
      "handover(design, { docs: true, support: true });",
    ].join("\n");
    let i = 0;
    const id = setInterval(() => {
      i = i > text.length + 40 ? 0 : i + 1;
      el.textContent = text.slice(0, Math.min(i, text.length)) + (i % 2 ? "_" : " ");
    }, 55);
    return () => clearInterval(id);
  }, []);

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <section ref={section} className="forge relative bg-ground" style={{ height: `${C * 100}svh` }} aria-label="What DreamForge builds">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div ref={canvasHost} className="absolute inset-0" aria-hidden="true" />
        {!gl && (
          <div className="absolute inset-0 grid place-items-center pb-[30vh] text-ink/90" aria-hidden="true"><Mark size={140} /></div>
        )}

        {/* the frame, as in the intro */}
        <div className="pointer-events-none absolute inset-3 md:inset-5" aria-hidden="true">
          <span className="hud-c tl" /><span className="hud-c tr" /><span className="hud-c bl" /><span className="hud-c br" />
        </div>
        <pre ref={typed} className="pointer-events-none absolute left-8 top-[104px] hidden max-w-[34ch] whitespace-pre-wrap font-mono text-[11px] leading-[1.7] text-faint xl:block" aria-hidden="true" />

        {chapters.map((c, i) => {
          const Head = i === 0 ? "h1" : "h2";
          const on = i === ch && (i > 0 || ready);
          return (
            <div key={c.key} data-ch={i} className={`forge-ch absolute inset-0 ${on ? "is-on" : ""}`}>
              <div data-fit-top className="forge-top absolute inset-x-[var(--gut)] top-[clamp(92px,12.5vh,128px)] text-center">
                <Head className="mx-auto max-w-[18ch] text-[clamp(34px,5vw,76px)] font-semibold leading-[1] tracking-[-0.045em]">{c.title}</Head>
              </div>
              {/* the title block of an engineering drawing: hairline cells across the frame, no box */}
              <div data-fit-bottom className="forge-panel isolate absolute inset-x-3 bottom-3 grid border-t border-white/15 md:inset-x-5 md:bottom-5 md:grid-cols-[minmax(170px,1fr)_minmax(0,2.2fr)_auto]">
                <div className="flex items-center justify-between gap-4 px-1 py-3 font-mono text-[11px] text-faint md:grid md:content-between md:justify-normal md:px-5 md:py-5">
                  <span><span className="text-ink">{pad(i + 1)}</span> / {pad(C)}</span>
                  <span className="flex gap-1" aria-hidden="true">{chapters.map((x, j) => <span key={x.key} className={`h-px w-4 ${j <= i ? "bg-ink" : "bg-white/20"}`} />)}</span>
                  <span className="md:mt-3">{c.key}</span>
                </div>
                <p className="border-t border-white/10 px-1 py-4 text-[15px] leading-relaxed text-ink/80 md:border-l md:border-t-0 md:px-6 md:py-5 md:text-[16px]">{c.body}</p>
                <div className="flex flex-wrap items-center gap-2 border-t border-white/10 px-1 pb-1 pt-4 md:border-l md:border-t-0 md:px-6 md:py-5">
                  {c.links.map((l) =>
                    l.ext ? (
                      <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className={`btn ${l.primary ? "btn-primary" : "btn-ghost"} btn-sm`}>{l.label}</a>
                    ) : (
                      <Link key={l.href} href={l.href} className={`btn ${l.primary ? "btn-primary" : "btn-ghost"} btn-sm`}>{l.label}</Link>
                    ),
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
