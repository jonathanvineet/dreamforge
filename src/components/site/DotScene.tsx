"use client";

import { useEffect, useRef } from "react";

/* The feedback page's picture, rebuilt in dots: a man facing the suit in its lit case. The photo only supplies light and
   colour; what is drawn is one dot per sample, with the man, the suit and the wall at different depths. By night bright
   areas get the larger dots; by day the dark areas do, like print on paper. The photo is wide, so it is recomposed for a
   tall space: the man is moved in close, looking over his shoulder at the suit.
   The canvas covers the window behind the page and is aimed at this element, so the picture has no frame.
   To use another picture, change SRC and the three outlines (in a 1200 x 632 frame). */

const SRC = "/assets/img/feedback-scene.jpg";
type Outline = [number, number][];
const HEAD: Outline = [[212, 200], [228, 150], [270, 122], [330, 116], [400, 129], [438, 162], [448, 220], [441, 290], [433, 350], [408, 402], [255, 402], [235, 350], [213, 322], [205, 250]];
const BODY: Outline = [[0, 632], [0, 505], [190, 455], [255, 400], [410, 400], [440, 450], [600, 500], [655, 632]];
const SUIT: Outline = [[731, 34], [740, 10], [750, 12], [766, 27], [826, 25], [838, 6], [852, 6], [856, 60], [858, 190], [970, 240], [1040, 370], [1046, 632], [655, 632], [660, 520], [565, 480], [600, 310], [640, 250], [745, 205], [722, 110], [725, 55]];
const inside = (o: Outline, x: number, y: number) => {
  let hit = false;
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
    const [a, b] = o[i], [c, d] = o[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
};

/** The part of the photo that fills this element, and where the man is moved to (scaled about the bottom edge). */
const VIEW = { left: 400, right: 1100 }, HALF = (VIEW.right - VIEW.left) / 2, MIDDLE = (VIEW.right + VIEW.left) / 2;
const MAN = { scale: 0.8, shift: 240 };
const isMan = (x: number, y: number) => inside(HEAD, x, y) || inside(BODY, x, y);

/** x, y, z, random · night weight, day weight · r, g, b */
const STRIDE = 9;
function sample(img: HTMLImageElement, W: number) {
  const H = Math.round((W * 632) / 1200), k = document.createElement("canvas");
  k.width = W; k.height = H;
  const g = k.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, W, H);
  const px = g.getImageData(0, 0, W, H).data, lum = new Float32Array(W * H), out: number[] = [];
  for (let i = 0; i < W * H; i++) lum[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / 255;
  const around = (x: number, y: number) => {
    let s = 0, n = 0;
    for (let v = Math.max(0, y - 3); v <= Math.min(H - 1, y + 3); v++) for (let u = Math.max(0, x - 3); u <= Math.min(W - 1, x + 3); u++) { s += lum[v * W + u]; n++; }
    return s / n;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, x0 = (x / W) * 1200, y0 = (y / H) * 632, man = isMan(x0, y0), suit = !man && inside(SUIT, x0, y0);
    const X = man ? x0 * MAN.scale + MAN.shift : x0, Y = man ? 632 - (632 - y0) * MAN.scale : y0;
    // nothing shows through the man where he stands now; his own dots sit closer together, so fewer are needed
    if (man ? Math.random() > 0.72 : isMan((X - MAN.shift) / MAN.scale, 632 - (632 - Y) / MAN.scale)) continue;
    // toward the edges the dots thin out, shrink and drift off; the suit keeps its ears
    const keep = Math.min(1, Math.max(0, Math.min((632 - Y) / 90, man ? (X - 250) / 150 : suit ? 1 : Math.min((X - 425) / 70, (1125 - X) / 110, Y / 70)))), loose = (1 - keep) ** 2;
    if (Math.random() > keep * 1.15 + 0.04) continue;
    const sharp = Math.min(1, Math.max(0, lum[i] + (lum[i] - around(x, y)) * 1.5)), fade = 0.25 + 0.75 * keep;
    const night = Math.min(1, Math.pow(sharp * 1.55, 1.12)) * fade, day = Math.pow(1 - Math.min(1, sharp * 1.25), 1.5) * fade;
    if (Math.max(night, day) < 0.03) continue;
    const z = (man ? 0.2 : suit ? 0.06 : -0.1 - 0.08 * Math.cos((X - 750) / 300)) + (lum[i] - 0.3) * 0.11 + (Math.random() - 0.5) * loose * 0.5;
    const top = Math.max(px[i * 4], px[i * 4 + 1], px[i * 4 + 2], 1), hue = Math.min(1, top / 90); // near black the photo's colour is only noise
    out.push(
      (X + (Math.random() - 0.5) * (1.3 + loose * 130) - MIDDLE) / HALF, (316 - Y - (Math.random() - 0.5) * (1.3 + loose * 110)) / HALF, z, Math.random(),
      night, day, 1 - (1 - px[i * 4] / top) * hue, 1 - (1 - px[i * 4 + 1] / top) * hue, 1 - (1 - px[i * 4 + 2] / top) * hue,
    );
  }
  return new Float32Array(out);
}

const VERTEX = `
  attribute vec4 aP; attribute vec2 aW; attribute vec3 aC;
  uniform float uT, uMix, uDot, uYaw, uPitch, uDay, uLight, uWarm, uFade; uniform vec2 uM, uFit, uAt;
  varying vec4 v;
  void main() {
    float r = aP.w, m = clamp((uMix - r * .45) / .55, 0., 1.); m = m * m * (3. - 2. * m);
    vec3 p = mix(vec3(sin(r * 913.) * 2.6, cos(r * 571.) * 1.7, sin(r * 337.) * 1.6), aP.xyz, m);
    float air = sin(m * 3.14159), w = m * 7. + r * 6.283;
    p += vec3(cos(w), sin(w), sin(w * .7)) * air * (.06 + r * .2);
    p.xy += vec2(sin(uT * .7 + r * 40.), cos(uT * .6 + r * 27.)) * .0008;
    float c = cos(uYaw), s = sin(uYaw); p = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x);
    c = cos(uPitch); s = sin(uPitch); p = vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z);
    float d = 4. / (4. - p.z); vec2 q = p.xy * d;
    vec2 e = q - uM; float n = smoothstep(.17, 0., length(e)); q += normalize(e + 1e-4) * n * n * .06;
    gl_Position = vec4(q * uFit + uAt, 0., 1.);
    float weight = mix(aW.x * uLight, aW.y, uDay);
    gl_PointSize = uDot * d * (.5 + .75 * sqrt(weight)) * (1. + air * .6);
    vec3 ink = mix(min(vec3(1.), aC * 1.05 + .04), aC * vec3(.2, .22, .26), uDay);
    v = vec4(mix(ink, vec3(1., .36, .12), max(air * .85, uWarm * .6)), smoothstep(0., .3, m) * weight * (.88 + .12 * sin(uT * 1.7 + r * 60.)) * uFade);
  }`;
const FRAGMENT = `precision mediump float; varying vec4 v;
  void main() { float d = length(gl_PointCoord - .5); if (d > .5) discard; float a = v.a * smoothstep(.5, .28, d); gl_FragColor = vec4(v.rgb * a, a); }`;
const UNIFORMS = ["uT", "uMix", "uDot", "uYaw", "uPitch", "uDay", "uLight", "uWarm", "uFade", "uM", "uFit", "uAt"] as const;

function run(host: HTMLElement, points: Float32Array, columns: number, want: { rating: number; sent: boolean }) {
  const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return () => {};
  canvas.className = "dot-scene__canvas";
  host.appendChild(canvas);
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  ([["aP", 4, 0], ["aW", 2, 4], ["aC", 3, 6]] as const).forEach(([name, size, at]) => {
    const l = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, STRIDE * 4, at * 4);
  });
  gl.enable(gl.BLEND);
  const u = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(program, n)])) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, dpr = Math.min(2, devicePixelRatio || 1);
  let raf = 0, last = 0, t = 0, mix = still ? 1 : 0, yaw = 0, pitch = 0, turn = 0, light = 1, warm = 0, mouse: [number, number] | null = null, held: number | null = null, onScreen = true;
  const theme = () => {
    const day = document.documentElement.dataset.theme === "day";
    gl.uniform1f(u.uDay, day ? 1 : 0);
    gl.blendFunc(gl.ONE, day ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
  };
  const size = () => { canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr; gl.viewport(0, 0, canvas.width, canvas.height); };
  const frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)), k = still ? 1 : Math.min(1, dt * 4);
    last = now;
    if (!still) t += dt;
    mix = Math.min(1, mix + dt / 3);
    const b = host.getBoundingClientRect(), vw = canvas.clientWidth || 1, vh = canvas.clientHeight || 1, half = b.width / 2, cx = b.left + half, cy = b.top + b.height / 2;
    const mx = mouse ? (mouse[0] - cx) / half : 9, my = mouse ? (cy - mouse[1]) / half : 9;
    const lean = !still && mouse ? Math.max(-1, Math.min(1, mx)) * 0.09 : 0, nod = !still && mouse ? Math.max(-1, Math.min(1, my)) * -0.05 : 0;
    yaw += (turn + lean + (still ? 0 : Math.sin(t * 0.35) * 0.07) - yaw) * k; pitch += (nod - pitch) * k;
    // the case is lit as brightly as the rating; the whole scene warms once feedback is sent
    light += ((want.rating ? 0.5 + want.rating * 0.12 : 1) - light) * k; warm += ((want.sent ? 1 : 0) - warm) * k * 0.5;
    gl.uniform1f(u.uT, t); gl.uniform1f(u.uMix, mix); gl.uniform1f(u.uYaw, yaw); gl.uniform1f(u.uPitch, pitch); gl.uniform1f(u.uLight, light); gl.uniform1f(u.uWarm, warm);
    gl.uniform1f(u.uFade, Math.min(1, Math.max(0, (Math.min(vh, b.bottom) - Math.max(0, b.top)) / (b.height * 0.5 || 1))));
    gl.uniform1f(u.uDot, Math.max(1.3 * dpr, ((b.width * dpr) / (columns * (VIEW.right - VIEW.left) / 1200)) * 1.12));
    gl.uniform2f(u.uM, mx, my); gl.uniform2f(u.uFit, b.width / vw, b.width / vh); gl.uniform2f(u.uAt, (cx / vw) * 2 - 1, 1 - (cy / vh) * 2);
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, points.length / STRIDE);
    raf = onScreen ? requestAnimationFrame(frame) : 0;
  };
  const io = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting; canvas.style.visibility = onScreen ? "visible" : "hidden";
    if (onScreen && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  });
  const ro = new ResizeObserver(size), watch = new MutationObserver(theme);
  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse") mouse = [e.clientX, e.clientY];
    if (held !== null) { turn = Math.max(-0.6, Math.min(0.6, turn + (e.clientX - held) * 0.005)); held = e.clientX; }
  };
  const down = (e: PointerEvent) => { held = e.clientX; host.setPointerCapture(e.pointerId); }, up = () => { held = null; }, out = () => { mouse = null; };
  addEventListener("pointermove", move, { passive: true }); document.documentElement.addEventListener("pointerleave", out);
  host.addEventListener("pointerdown", down); host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  theme(); size(); ro.observe(canvas); io.observe(host);
  return () => {
    onScreen = false;
    cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); watch.disconnect();
    removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", out);
    host.removeEventListener("pointerdown", down); host.removeEventListener("pointerup", up); host.removeEventListener("pointercancel", up);
    gl.getExtension("WEBGL_lose_context")?.loseContext(); canvas.remove();
  };
}

export function DotScene({ rating, sent }: { rating: number; sent: boolean }) {
  const host = useRef<HTMLDivElement>(null), want = useRef({ rating, sent });
  want.current.rating = rating; want.current.sent = sent;
  useEffect(() => {
    const el = host.current, img = new Image(), columns = innerWidth < 820 ? 340 : 580;
    let stop: (() => void) | undefined, gone = false;
    img.src = SRC;
    img.decode().then(() => { if (el && !gone) stop = run(el, sample(img, columns), columns, want.current); }).catch(() => {}); // the page works without its picture
    return () => { gone = true; stop?.(); };
  }, []);
  return <div ref={host} className="dot-scene" aria-hidden="true" />;
}
