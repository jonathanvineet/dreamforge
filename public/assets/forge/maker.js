/*
  DreamForge forge: the maker at the anvil, drawn in dots.

  One fixed WebGL2 canvas ([data-forge-canvas]) carries three things:
    1. the maker: an anvil on a stump and a figure with a sledgehammer raised overhead, about 27,000
       points sampled over simple solids and thinned by a key light from the upper left, seen from
       above and to the left. The hammer comes down on the hot bar every 6 to 8 s (or on a click in
       the hero), sparks fly, a ring runs through the anvil. The pointer pushes dots aside and turns
       the camera a few degrees. Scrolling away takes the maker apart from the top down; its dots rise.
    2. strike sparks, in the same 3D space.
    3. embers in screen space that rise from the foot of the screen while the page scrolls down.

  The canvas sits over the page with mix-blend-mode: screen, cleared to black, so only light is added:
  the dots glow on the dark grounds and all but vanish on the light one.
  Reduced motion, no WebGL2 or a failed shader: nothing mounts and the hero keeps its still poster.
  Poster mode (renderPoster) draws one still frame of the maker at rest for the hero's poster image.
*/

const TAU = Math.PI * 2;

// ---------- small maths ----------
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const v3 = (x, y, z) => [x, y, z];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut3 = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut3 = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}
function lookAt(eye, target, up) {
  const z = norm(sub(eye, target)), x = norm(cross(up, z)), y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}
function mat4mul(a, b) { // a * b, column-major
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
function rotYAbout(p, yaw) { // rotation about the vertical axis through p
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const t1 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, p[0], p[1], p[2], 1];
  const r = [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
  const t2 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p[0], -p[1], -p[2], 1];
  return mat4mul(t1, mat4mul(r, t2));
}
function project(m, p) {
  const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
  const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
  const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  return [x / w, y / w, w];
}

// ---------- the scene, in metres; y up, the viewer on the -z side ----------
const PIVOT = v3(0, 1.47, 0.62);        // the shoulder line: arms and hammer turn about x through here
const STRIKE = v3(0.06, 0.85, 0.0);      // the top of the hot bar, where the hammer lands
const HEAD_HALF = 0.11;                  // half the hammer head's length, along its swing
const THETA_REST = -0.40;                // hammer head direction at rest: up and a little back
const LIGHT = norm(v3(-0.62, 0.86, -0.42));
const CAM_TARGET = v3(0.02, 1.05, 0.32);
const CAM_DIR = norm(v3(-0.5, 0.5, -0.78)); // from the target toward the eye: above, left, in front
const CAM_DIST = 3.9;
const FOV = 0.74;
const EYE = [CAM_TARGET[0] + CAM_DIR[0] * CAM_DIST, CAM_TARGET[1] + CAM_DIR[1] * CAM_DIST, CAM_TARGET[2] + CAM_DIR[2] * CAM_DIST];


// u(theta): unit direction in the y-z plane, theta turning +y toward -z (forward, over the top)
const uDir = (t) => v3(0, Math.cos(t), -Math.sin(t));
const tDir = (t) => v3(0, -Math.sin(t), -Math.cos(t)); // d u / d theta

function swingGeometry() {
  const d = sub(STRIKE, PIVOT);
  const D = Math.hypot(d[1], d[2]);
  const R = Math.sqrt(Math.max(0.01, D * D - HEAD_HALF * HEAD_HALF));
  const thetaS = Math.atan2(-d[2], d[1]);
  const phi = Math.atan2(HEAD_HALF, R);
  const impact = thetaS - phi - THETA_REST; // the turn that brings the head's face onto the bar
  return { R, impact };
}

// Samplers return [position, normal]
function makeSamplers(rnd) {
  const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
  const sphereDir = () => norm(v3(gauss(), gauss(), gauss()));
  return {
    ellipsoid(c, r) {
      const u = sphereDir();
      return [add(c, [u[0] * r[0], u[1] * r[1], u[2] * r[2]]), norm([u[0] / r[0], u[1] / r[1], u[2] / r[2]])];
    },
    // a tapered tube from a to b, radius ra to rb, squashed by sq = [sx, sz] across its axis; with round ends
    capsule(a, b, ra, rb, sq = [1, 1]) {
      const ax = sub(b, a), L = len(ax), dir = mul(ax, 1 / L);
      const ref = Math.abs(dir[1]) < 0.9 ? v3(0, 1, 0) : v3(1, 0, 0);
      const e1 = norm(cross(dir, ref)), e2 = cross(dir, e1);
      const endA = ra * ra, endB = rb * rb, side = (ra + rb) * L;
      const pick = rnd() * (side + endA + endB);
      if (pick < side) {
        const t = rnd(), r = lerp(ra, rb, t), ang = rnd() * TAU;
        const off = add(mul(e1, Math.cos(ang) * r * sq[0]), mul(e2, Math.sin(ang) * r * sq[1]));
        return [add(add(a, mul(ax, t)), off), norm(add(mul(e1, Math.cos(ang) / sq[0]), mul(e2, Math.sin(ang) / sq[1])))];
      }
      const atB = pick > side + endA, c = atB ? b : a, r = atB ? rb : ra;
      let u = sphereDir();
      if (dot(u, dir) * (atB ? 1 : -1) < 0) u = mul(u, -1);
      return [add(c, mul(u, r)), u];
    },
    // a box between y0 and y1 whose half widths go from (hx0, hz0) at the foot to (hx1, hz1) at the top
    frustum(cx, cz, y0, y1, hx0, hz0, hx1, hz1, faces = { top: 1, bottom: 0 }) {
      const h = y1 - y0;
      const sx = (hx0 + hx1) * h * 2, sz = (hz0 + hz1) * h * 2;
      const top = faces.top ? hx1 * hz1 * 4 : 0, bot = faces.bottom ? hx0 * hz0 * 4 : 0;
      let pick = rnd() * (sx + sz + top + bot);
      if (pick < top) return [v3(cx + (rnd() * 2 - 1) * hx1, y1, cz + (rnd() * 2 - 1) * hz1), v3(0, 1, 0)];
      pick -= top;
      if (pick < bot) return [v3(cx + (rnd() * 2 - 1) * hx0, y0, cz + (rnd() * 2 - 1) * hz0), v3(0, -1, 0)];
      pick -= bot;
      const t = rnd(), y = y0 + h * t, hx = lerp(hx0, hx1, t), hz = lerp(hz0, hz1, t);
      if (pick < sx) {
        const s = rnd() < 0.5 ? -1 : 1;
        return [v3(cx + s * hx, y, cz + (rnd() * 2 - 1) * hz), norm(v3(s, -(hx1 - hx0) / h * s * s, 0))];
      }
      const s = rnd() < 0.5 ? -1 : 1;
      return [v3(cx + (rnd() * 2 - 1) * hx, y, cz + s * hz), norm(v3(0, -(hz1 - hz0) / h, s))];
    },
    // an oriented box: centre, three unit axes and half sizes
    obox(c, ax, ay, az, hx, hy, hz) {
      const faces = [[hy * hz, ax, hx, ay, hy, az, hz], [hx * hz, ay, hy, ax, hx, az, hz], [hx * hy, az, hz, ax, hx, ay, hy]];
      const total = faces.reduce((s, f) => s + f[0], 0);
      let pick = rnd() * total, f = faces[0];
      for (const ff of faces) { if (pick < ff[0]) { f = ff; break; } pick -= ff[0]; }
      const s = rnd() < 0.5 ? -1 : 1;
      const p = add(add(add(c, mul(f[1], s * f[2])), mul(f[3], (rnd() * 2 - 1) * f[4])), mul(f[5], (rnd() * 2 - 1) * f[6]));
      return [p, mul(f[1], s)];
    },
    cylinder(c, r, y0, y1) {
      const side = TAU * r * (y1 - y0), top = Math.PI * r * r;
      if (rnd() * (side + top) < top) {
        const a = rnd() * TAU, rr = r * Math.sqrt(rnd());
        return [v3(c[0] + Math.cos(a) * rr, y1, c[2] + Math.sin(a) * rr), v3(0, 1, 0)];
      }
      const a = rnd() * TAU;
      return [v3(c[0] + Math.cos(a) * r * (1 + (rnd() - 0.5) * 0.04), lerp(y0, y1, rnd()), c[2] + Math.sin(a) * r), v3(Math.cos(a), 0, Math.sin(a))];
    },
  };
}

// group: 0 still, 1 arms and handle (turn with the swing), 2 the hot bar, 3 the hammer head (turns, warm)
function buildScene(scale = 1, seed = 7) {
  const rnd = mulberry(seed);
  const S = makeSamplers(rnd);
  const { R } = swingGeometry();
  const head = add(PIVOT, mul(uDir(THETA_REST), R));
  const headT = tDir(THETA_REST), headU = uDir(THETA_REST);
  const hX = 0.06;
  const handAt = (r, x) => { const p = add(PIVOT, mul(uDir(THETA_REST), r)); return v3(x, p[1], p[2]); };
  const handL = handAt(0.50, hX - 0.045), handR = handAt(0.50, hX + 0.045);
  const elbowL = v3(-0.215, 1.71, 0.76), elbowR = v3(0.235, 1.72, 0.75);
  const shL = v3(-0.20, PIVOT[1], PIVOT[2]), shR = v3(0.20, PIVOT[1], PIVOT[2]);

  // solids that know their inside, so a dot buried in another solid of its group is dropped: one surface, no seams
  const cap = (a, b, ra, rb, sq = [1, 1]) => {
    const ax = sub(b, a), L2a = dot(ax, ax), dir = norm(ax);
    const ref = Math.abs(dir[1]) < 0.9 ? v3(0, 1, 0) : v3(1, 0, 0);
    const e1 = norm(cross(dir, ref)), e2 = cross(dir, e1);
    return {
      f: () => S.capsule(a, b, ra, rb, sq),
      inside: (p) => {
        const t = clamp(dot(sub(p, a), ax) / L2a), o = sub(p, add(a, mul(ax, t)));
        const r = lerp(ra, rb, t) * 0.97, x = dot(o, e1) / sq[0], y = dot(o, e2) / sq[1], z = dot(o, dir);
        return x * x + y * y + z * z < r * r;
      },
    };
  };
  const ell = (c, r) => ({
    f: () => S.ellipsoid(c, r),
    inside: (p) => { const d = sub(p, c); return (d[0] / r[0]) ** 2 + (d[1] / r[1]) ** 2 + (d[2] / r[2]) ** 2 < 0.94; },
  });
  // the anvil turns about a vertical axis through the strike point, so its profile faces the camera
  const ca = Math.cos(Math.PI + 0.57), sa = Math.sin(Math.PI + 0.57);
  const turnP = (p) => { const x = p[0] - STRIKE[0], z = p[2] - STRIKE[2]; return v3(ca * x + sa * z + STRIKE[0], p[1], -sa * x + ca * z + STRIKE[2]); };
  const turnN = (n) => v3(ca * n[0] + sa * n[2], n[1], -sa * n[0] + ca * n[2]);
  const turned = (f) => () => { const [p, n] = f(); return [turnP(p), turnN(n)]; };
  const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);

  const trunk = cap(v3(0, 0.9, 0.64), v3(0, 1.36, 0.6), 0.165, 0.205, [1.18, 0.7]);
  const chest = ell(v3(0, 1.32, 0.6), v3(0.235, 0.16, 0.135));
  const neck = cap(v3(0, 1.48, 0.61), v3(0, 1.6, 0.585), 0.052, 0.046);
  const headS = ell(v3(0, 1.66, 0.57), v3(0.092, 0.118, 0.104));
  const shoulderL = ell(v3(-0.19, 1.44, 0.62), v3(0.066, 0.064, 0.066)), shoulderR = ell(v3(0.19, 1.44, 0.62), v3(0.066, 0.064, 0.066));
  const thighL = cap(v3(-0.14, 0.5, 0.58), v3(-0.1, 0.95, 0.63), 0.07, 0.092), thighR = cap(v3(0.15, 0.5, 0.58), v3(0.1, 0.95, 0.63), 0.07, 0.092);
  const shinL = cap(v3(-0.13, 0.09, 0.62), v3(-0.14, 0.5, 0.58), 0.052, 0.068), shinR = cap(v3(0.15, 0.09, 0.62), v3(0.15, 0.5, 0.58), 0.052, 0.068);
  const body = [trunk, chest, neck, headS, shoulderL, shoulderR, thighL, thighR, shinL, shinR];
  const upL = cap(shL, elbowL, 0.058, 0.046), upR = cap(shR, elbowR, 0.058, 0.046);
  const foreL = cap(elbowL, handL, 0.046, 0.036), foreR = cap(elbowR, handR, 0.046, 0.036);
  const fistL = ell(handL, v3(0.046, 0.052, 0.046)), fistR = ell(handR, v3(0.046, 0.052, 0.046));
  const arms = [upL, upR, foreL, foreR, fistL, fistR];

  const parts = [
    // the stump and the anvil
    { n: 1400, g: 0, d: 0.00, f: turned(() => S.cylinder(v3(0.05, 0, 0), 0.23, 0.0, 0.38)) },
    { n: 1300, g: 0, d: 0.05, f: turned(() => S.frustum(0.05, 0, 0.38, 0.49, 0.27, 0.2, 0.15, 0.11, { top: 0, bottom: 0 })) },
    { n: 700, g: 0, d: 0.08, f: turned(() => S.frustum(0.05, 0, 0.49, 0.62, 0.15, 0.11, 0.115, 0.085, { top: 0, bottom: 0 })) },
    { n: 2300, g: 0, d: 0.12, f: turned(() => S.frustum(0.06, 0, 0.62, 0.795, 0.18, 0.09, 0.27, 0.11, { top: 0, bottom: 0 })) },
    { n: 1700, g: 0, d: 0.14, f: turned(() => S.obox(v3(0.06, 0.8, 0), X, Y, Z, 0.27, 0.005, 0.11)) },                   // the face, lit
    { n: 1700, g: 0, d: 0.16, f: turned(() => S.capsule(v3(-0.2, 0.735, 0), v3(-0.66, 0.785, 0), 0.085, 0.006, [1, 0.9])) }, // the horn
    { n: 520, g: 0, d: 0.16, f: turned(() => S.obox(v3(0.39, 0.765, 0), X, Y, Z, 0.07, 0.035, 0.09)) },                   // the heel
    // the hot bar on the face
    { n: 820, g: 2, d: 0.95, f: turned(() => S.obox(v3(0.1, 0.8275, 0), X, Y, Z, 0.25, 0.0175, 0.022)) },
    // the maker: feet, legs, the trunk, the apron, the head
    { n: 280, g: 0, d: 0.22, f: () => S.obox(v3(-0.13, 0.04, 0.55), X, Y, Z, 0.055, 0.04, 0.12) },
    { n: 280, g: 0, d: 0.22, f: () => S.obox(v3(0.15, 0.04, 0.56), X, Y, Z, 0.055, 0.04, 0.12) },
    { n: 750, g: 0, d: 0.26, s: shinL, set: body }, { n: 750, g: 0, d: 0.26, s: shinR, set: body },
    { n: 900, g: 0, d: 0.3, s: thighL, set: body }, { n: 900, g: 0, d: 0.3, s: thighR, set: body },
    { n: 3600, g: 0, d: 0.36, s: trunk, set: body },
    { n: 2200, g: 0, d: 0.42, s: chest, set: body },
    { n: 420, g: 0, d: 0.44, s: shoulderL, set: body }, { n: 420, g: 0, d: 0.44, s: shoulderR, set: body },
    { n: 260, g: 0, d: 0.46, s: neck, set: body },
    { n: 1500, g: 0, d: 0.5, s: headS, set: body },
    { n: 1900, g: 0, d: 0.4, f: () => S.obox(v3(0, 0.96, 0.462), X, norm(v3(0, 1, 0.07)), norm(v3(0, -0.07, 1)), 0.195, 0.4, 0.005) }, // the leather apron
    // the arms and the hammer, raised
    { n: 680, g: 1, d: 0.55, s: upL, set: arms }, { n: 680, g: 1, d: 0.55, s: upR, set: arms },
    { n: 560, g: 1, d: 0.6, s: foreL, set: arms }, { n: 560, g: 1, d: 0.6, s: foreR, set: arms },
    { n: 200, g: 1, d: 0.64, s: fistL, set: arms }, { n: 200, g: 1, d: 0.64, s: fistR, set: arms },
    { n: 600, g: 1, d: 0.68, f: () => S.capsule(handAt(0.4, hX), handAt(R - 0.02, hX), 0.017, 0.019) },
    { n: 1400, g: 3, d: 0.74, f: () => S.obox(v3(hX, head[1], head[2]), X, headU, headT, 0.05, 0.052, HEAD_HALF) },
  ];

  const L2 = LIGHT;
  const out = [];
  for (const part of parts) {
    const want = Math.round(part.n * scale);
    let got = 0, tries = 0;
    while (got < want && tries < want * 6) {
      tries++;
      const [p, nrm] = part.s ? part.s.f() : part.f();
      if (part.set && part.set.some((o) => o !== part.s && o.inside(p))) continue;
      const lit = Math.max(0, dot(nrm, L2));
      const toEye = norm(sub(EYE, p));
      const facing = dot(nrm, toEye);
      if (facing < -0.15 && rnd() < 0.85) continue;                 // the far side mostly drops out
      const rim = Math.pow(1 - Math.abs(facing), 3) * 0.75;          // the silhouette catches the light
      const b = Math.min(1, 0.04 + Math.pow(lit, 1.35) * 0.96 + rim * (0.35 + 0.65 * lit));
      if (rnd() > 0.08 + 0.92 * Math.pow(b, 0.85)) continue;        // shadow sides thin out to a few dots
      // the scatter the dots fly in from on load: out and up from their home, like ash
      const sc = add(p, v3((rnd() - 0.5) * 3.4, (rnd() - 0.3) * 2.6, (rnd() - 0.5) * 2.4));
      out.push(p[0], p[1], p[2], sc[0], sc[1], sc[2], b, part.g, part.d + rnd() * 0.25, rnd());
      got++;
    }
  }
  return new Float32Array(out);
}

// ---------- shaders ----------
const MAKER_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aHome;
layout(location=1) in vec3 aScatter;
layout(location=2) in vec4 aInfo; // bright, group, delay, rand
uniform mat4 uVP;
uniform vec4 uFit;
uniform float uSwing, uBuild, uDis, uHeat, uRing, uTime, uDip, uPx, uAspect, uPtrR;
uniform vec3 uPivot, uStrike, uPtr;
uniform vec2 uYRange;
out vec4 vCol;
vec3 rotX(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
void main() {
  float bright = aInfo.x, g = aInfo.y, delay = aInfo.z, rnd = aInfo.w;
  vec3 home = aHome;
  // breathing, and a small dip of the body on the blow
  float upper = smoothstep(0.95, 1.8, home.y) * step(0.3, home.z);
  home.y += upper * (sin(uTime * 1.5) * 0.006 - uDip * 0.035);
  if (g == 1.0 || g == 3.0) {
    vec3 piv = uPivot + vec3(0.0, sin(uTime * 1.5) * 0.006 - uDip * 0.035, 0.0);
    home = piv + rotX(aHome - uPivot, -uSwing);
  }
  float k = clamp((uBuild - delay * 1.15) / 0.9, 0.0, 1.0);
  k = 1.0 - pow(1.0 - k, 3.0);
  vec3 pos = mix(aScatter, home, k);
  // scrolled away: the maker comes apart from the top down, its dots rise
  float h = clamp((aHome.y - uYRange.x) / (uYRange.y - uYRange.x), 0.0, 1.0);
  float d = clamp((uDis * 1.75 - (1.0 - h) * 0.95 - rnd * 0.28) / 0.42, 0.0, 1.0);
  pos.y += d * d * (1.4 + rnd * 2.2);
  pos.x += (rnd - 0.5) * d * 0.9;
  pos.z += (fract(rnd * 7.31) - 0.5) * d * 0.9;
  vec4 clip = uVP * vec4(pos, 1.0);
  vec2 ndc = clip.xy / clip.w * uFit.xy + uFit.zw;
  // the pointer pushes dots aside; they spring back as it moves on
  vec2 dv = ndc - uPtr.xy; dv.x *= uAspect;
  float dd = length(dv);
  float push = uPtr.z * exp(-dd * dd / (uPtrR * uPtrR)) * uPtrR * 0.55;
  vec2 pushV = (dd > 1e-4 ? dv / dd : vec2(0.0)) * push; pushV.x /= uAspect;
  ndc += pushV;
  gl_Position = vec4(ndc, clamp(clip.z / clip.w, -1.0, 1.0), 1.0);
  // light: the anvil rings on the blow
  float ring = 0.0;
  if (g == 0.0 && uRing < 1.0) {
    float r3 = length(aHome - uStrike);
    ring = exp(-pow((r3 - uRing * 1.3) / 0.07, 2.0)) * (1.0 - uRing) * step(aHome.y, 0.86) * step(aHome.z, 0.35);
  }
  vec3 white = vec3(0.95, 0.93, 0.9);
  vec3 ember = vec3(1.0, 0.42, 0.1);
  vec3 col = white * (0.1 + 1.0 * bright);
  float size = uPx * (0.5 + 0.75 * bright);
  if (g == 2.0) {
    float hot = 0.55 + 0.45 * bright;
    col = mix(vec3(0.85, 0.16, 0.04), vec3(1.0, 0.72, 0.32), hot);
    col = mix(col, vec3(1.0, 0.97, 0.88), uHeat);
    col *= 1.15 + 0.25 * sin(uTime * 2.3 + rnd * 6.0) * 0.4;
    size *= 1.15 + uHeat * 0.5;
  } else if (g == 3.0) {
    col = mix(col, ember * 0.9, 0.16 + 0.2 * uHeat);
  }
  col += ember * ring * 1.6;
  col = mix(col, ember * (0.8 + rnd * 0.6), d);
  float a = k * (1.0 - d * d);
  vCol = vec4(col, a);
  gl_PointSize = size * (1.0 + d * 0.6) * (3.9 / clip.w);
}`;

const DOT_FS = `#version 300 es
precision mediump float;
in vec4 vCol;
out vec4 o;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  float a = smoothstep(0.5, 0.18, r) * vCol.a;
  o = vec4(vCol.rgb * a, 1.0);
}`;

// sparks: 3D position + (heat 0..1, size)
const SPARK_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aHS;
uniform mat4 uVP;
uniform vec4 uFit;
uniform float uPx;
out vec4 vCol;
void main() {
  vec4 clip = uVP * vec4(aPos, 1.0);
  vec2 ndc = clip.xy / clip.w * uFit.xy + uFit.zw;
  gl_Position = vec4(ndc, 0.0, 1.0);
  float h = aHS.x;
  vec3 col = h > 0.66 ? mix(vec3(1.0, 0.62, 0.2), vec3(1.0, 0.95, 0.8), (h - 0.66) / 0.34)
           : mix(vec3(0.55, 0.08, 0.02), vec3(1.0, 0.42, 0.1), h / 0.66);
  vCol = vec4(col, smoothstep(0.0, 0.25, h));
  gl_PointSize = aHS.y * uPx * (3.9 / clip.w);
}`;

// embers in screen space: px position + (heat, size px)
const EMBER_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
layout(location=1) in vec2 aHS;
uniform vec2 uView;
uniform float uDpr;
out vec4 vCol;
void main() {
  vec2 ndc = vec2(aPos.x / uView.x * 2.0 - 1.0, 1.0 - aPos.y / uView.y * 2.0);
  gl_Position = vec4(ndc, 0.0, 1.0);
  float h = aHS.x;
  vec3 col = mix(vec3(0.5, 0.07, 0.02), mix(vec3(1.0, 0.42, 0.1), vec3(1.0, 0.78, 0.42), clamp(h * 1.6 - 0.6, 0.0, 1.0)), clamp(h * 1.8, 0.0, 1.0));
  vCol = vec4(col, smoothstep(0.0, 0.3, h) * 0.95);
  gl_PointSize = aHS.y * uDpr;
}`;

function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}

// ---------- the renderer ----------
function createForge(canvas, { scale = 1, dpr = 1, withMaker = true, clear = [0, 0, 0] } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  const maker = compile(gl, MAKER_VS, DOT_FS);
  const spark = compile(gl, SPARK_VS, DOT_FS);
  const emberP = compile(gl, EMBER_VS, DOT_FS);

  const data = withMaker ? buildScene(scale) : new Float32Array(0);
  const count = data.length / 10;
  let yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i < count; i++) { const y = data[i * 10 + 1]; if (y < yMin) yMin = y; if (y > yMax) yMax = y; }

  const vaoM = gl.createVertexArray();
  gl.bindVertexArray(vaoM);
  const bufM = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufM);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24);

  const MAXS = 420, sparkData = new Float32Array(MAXS * 5);
  const vaoS = gl.createVertexArray();
  gl.bindVertexArray(vaoS);
  const bufS = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufS);
  gl.bufferData(gl.ARRAY_BUFFER, sparkData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);

  const MAXE = 260, emberData = new Float32Array(MAXE * 4);
  const vaoE = gl.createVertexArray();
  gl.bindVertexArray(vaoE);
  const bufE = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bufE);
  gl.bufferData(gl.ARRAY_BUFFER, emberData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
  gl.bindVertexArray(null);

  // the camera, and the cloud's bounds on screen at rest (the fit is computed from these)
  const proj = perspective(FOV, 1, 0.5, 30);
  const eye = add(CAM_TARGET, mul(CAM_DIR, CAM_DIST));
  const view0 = lookAt(eye, CAM_TARGET, v3(0, 1, 0));
  const vp0 = mat4mul(proj, view0);
  let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
  for (let i = 0; i < count; i += 3) {
    const q = project(vp0, [data[i * 10], data[i * 10 + 1], data[i * 10 + 2]]);
    if (q[0] < bx0) bx0 = q[0]; if (q[0] > bx1) bx1 = q[0]; if (q[1] < by0) by0 = q[1]; if (q[1] > by1) by1 = q[1];
  }
  const strikeNdc = project(vp0, STRIKE);
  const { impact } = swingGeometry();

  const sparks = [];
  const embers = [];
  const rnd = Math.random;

  function fitFor(stage, W, H, align) {
    // k: css px per ndc unit of the aspect-1 projection
    const k = Math.min(stage.w / (bx1 - bx0), stage.h / (by1 - by0)) * 0.96;
    const ox = stage.x + stage.w / 2 - ((bx0 + bx1) / 2) * k;
    let oy = stage.y + stage.h + by0 * k; // the stump's foot on the stage's foot
    if (align && align.strikeY != null) {
      // lock the anvil's face to a line of the layout when the maker still fits the stage
      const want = align.strikeY + strikeNdc[1] * k;
      const lo = stage.y + by1 * k, hi = stage.y + stage.h + by0 * k;
      oy = clamp(want, lo, hi);
    }
    return { fit: [2 * k / W, 2 * k / H, 2 * ox / W - 1, 1 - 2 * oy / H], k };
  }

  function spawnSparks(n) {
    for (let i = 0; i < n && sparks.length < MAXS; i++) {
      const floater = rnd() < 0.22;
      const a = rnd() * TAU, sp = floater ? 0.4 + rnd() * 0.6 : 1.2 + rnd() * 2.6;
      sparks.push({
        p: [STRIKE[0] + (rnd() - 0.5) * 0.05, STRIKE[1] + 0.01, STRIKE[2] + (rnd() - 0.5) * 0.04],
        v: [Math.cos(a) * sp * (floater ? 0.4 : 0.9), (floater ? 0.5 + rnd() * 0.6 : 0.8 + rnd() * 2.4), Math.sin(a) * sp * 0.9],
        g: floater ? -0.25 : -6.8, life: 0, max: floater ? 2.4 + rnd() * 2 : 0.45 + rnd() * 0.9, s: floater ? 1.3 + rnd() * 1.2 : 1.1 + rnd() * 1.6,
      });
    }
  }
  function spawnEmber(x, y, scaleV = 1) {
    if (embers.length >= MAXE) return;
    embers.push({ x, y, vx: (rnd() - 0.5) * 14, vy: -(50 + rnd() * 120) * scaleV, ph: rnd() * TAU, life: 0, max: 2.2 + rnd() * 3, s: 1.2 + rnd() * 2.4 });
  }

  function step(dt) {
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life += dt;
      if (s.life >= s.max) { sparks.splice(i, 1); continue; }
      s.v[1] += s.g * dt;
      const drag = Math.pow(0.35, dt);
      s.v[0] *= drag; s.v[2] *= drag;
      s.p[0] += s.v[0] * dt; s.p[1] += s.v[1] * dt; s.p[2] += s.v[2] * dt;
      if (s.p[1] < 0.8 && s.v[1] < 0 && Math.hypot(s.p[0] - STRIKE[0], s.p[2] - STRIKE[2]) < 0.26) { s.v[1] *= -0.3; s.p[1] = 0.8; }
    }
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i];
      e.life += dt;
      if (e.life >= e.max || e.y < -20) { embers.splice(i, 1); continue; }
      e.ph += dt * 1.7;
      e.x += (e.vx + Math.sin(e.ph) * 18) * dt;
      e.y += e.vy * dt;
      e.vy *= Math.pow(0.9, dt);
    }
  }

  function draw(st) {
    const { W, H, dpr: d } = st;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(clear[0], clear[1], clear[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.disable(gl.DEPTH_TEST);

    const showMaker = st.stage && st.dis < 1;
    let vp = null, fit = null, px = 2;
    if (showMaker) {
      const view = mat4mul(view0, rotYAbout(CAM_TARGET, st.yaw));
      vp = mat4mul(proj, view);
      const f = fitFor(st.stage, W, H, st.align);
      fit = f.fit;
      px = clamp(f.k / 330 * 1.45, 1.0, 2.2) * d;
      gl.useProgram(maker.p);
      const u = maker.u;
      gl.uniformMatrix4fv(u.uVP, false, vp);
      gl.uniform4fv(u.uFit, fit);
      gl.uniform1f(u.uSwing, st.swing);
      gl.uniform1f(u.uBuild, st.build);
      gl.uniform1f(u.uDis, st.dis);
      gl.uniform1f(u.uHeat, st.heat);
      gl.uniform1f(u.uRing, st.ring);
      gl.uniform1f(u.uTime, st.time);
      gl.uniform1f(u.uDip, st.dip);
      gl.uniform1f(u.uPx, px);
      gl.uniform1f(u.uAspect, W / H);
      gl.uniform1f(u.uPtrR, (st.ptrR || 80) / (H / 2));
      gl.uniform3fv(u.uPivot, PIVOT);
      gl.uniform3fv(u.uStrike, STRIKE);
      gl.uniform3fv(u.uPtr, st.ptr);
      gl.uniform2f(u.uYRange, yMin, yMax);
      gl.bindVertexArray(vaoM);
      gl.drawArrays(gl.POINTS, 0, count);

      // the glow over the hot bar, and the sparks
      let n = 0;
      const glow = 0.35 + st.heat * 0.65;
      sparkData.set([STRIKE[0] + 0.02, STRIKE[1], STRIKE[2], glow * 0.42, 34 + st.heat * 40], 0); n = 1;
      for (const s of sparks) {
        if (n >= MAXS) break;
        const h = 1 - s.life / s.max;
        sparkData.set([s.p[0], s.p[1], s.p[2], h, s.s], n * 5); n++;
      }
      gl.useProgram(spark.p);
      gl.uniformMatrix4fv(spark.u.uVP, false, vp);
      gl.uniform4fv(spark.u.uFit, fit);
      gl.uniform1f(spark.u.uPx, px * (1 - st.dis));
      gl.bindVertexArray(vaoS);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufS);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, sparkData, 0, n * 5);
      gl.drawArrays(gl.POINTS, 0, n);
    }

    if (embers.length) {
      let n = 0;
      for (const e of embers) {
        const h = 1 - e.life / e.max;
        emberData.set([e.x, e.y, h, e.s], n * 4); n++;
      }
      gl.useProgram(emberP.p);
      gl.uniform2f(emberP.u.uView, W, H);
      gl.uniform1f(emberP.u.uDpr, d);
      gl.bindVertexArray(vaoE);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufE);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, emberData, 0, n * 4);
      gl.drawArrays(gl.POINTS, 0, n);
    }
    gl.bindVertexArray(null);
  }

  return { gl, draw, step, spawnSparks, spawnEmber, impact, embers, sparks, count };
}

// ---------- the page: mount on the hero ----------
function stageRect(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
}

export function mount() {
  const hero = document.querySelector('[data-forge]');
  const mCanvas = hero && hero.querySelector('[data-forge-maker]');
  const eCanvas = document.querySelector('[data-forge-canvas]');
  const stageEl = hero && hero.querySelector('.forge-stage');
  if (!mCanvas || !eCanvas || !hero || !stageEl) return null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return null;

  const phone = matchMedia('(max-width: 639px)').matches;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  // two contexts: the maker and its sparks live in the hero; the embers rise over the whole page
  let forge, air;
  try {
    forge = createForge(mCanvas, { scale: phone ? 0.5 : 1, dpr, clear: [14 / 255, 12 / 255, 11 / 255] });
    air = createForge(eCanvas, { dpr, withMaker: false });
  } catch (err) { console.warn('[forge]', err); return null; }

  const root = document.documentElement;
  const pauseBtn = hero.querySelector('[data-forge-pause]');
  const h1 = hero.querySelector('h1');
  const facts = hero.querySelector('.hero__facts');

  let W = 0, H = 0, HW = 0, HH = 0;
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    eCanvas.width = Math.round(W * dpr); eCanvas.height = Math.round(H * dpr);
    HW = mCanvas.clientWidth; HH = mCanvas.clientHeight;
    mCanvas.width = Math.round(HW * dpr); mCanvas.height = Math.round(HH * dpr);
  }
  resize();
  addEventListener('resize', resize, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(mCanvas);

  // pointer, eased, in the hero canvas's own clip space
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, s: 0, ts: 0 };
  hero.addEventListener('pointermove', (e) => {
    const r = mCanvas.getBoundingClientRect();
    ptr.tx = (e.clientX - r.left) / r.width * 2 - 1; ptr.ty = 1 - (e.clientY - r.top) / r.height * 2; ptr.ts = e.pointerType === 'mouse' ? 1 : 0;
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { ptr.ts = 0; }, { passive: true });

  // the strike cycle
  const swing = { phase: 'build', t: 0, next: 2.9, angle: 0 };
  let heat = 0, ring = 1, dip = 0;
  function strike() { if (swing.phase === 'rest') { swing.phase = 'windup'; swing.t = 0; } }
  hero.addEventListener('click', (e) => { if (!e.target.closest('a, button, input, select, textarea, label')) strike(); });

  let paused = false;
  if (pauseBtn) {
    pauseBtn.hidden = false;
    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.setAttribute('aria-label', paused ? 'Play the forge animation' : 'Pause the forge animation');
      if (!paused) wake();
    });
  }

  let lastScroll = window.scrollY, scrollV = 0, idleAcc = 0, spawnAcc = 0;
  let build = 0, time = 0, last = performance.now(), running = false, ready = false;

  function frame(dt) {
    time += dt;
    build += dt;
    // scroll feeds the embers: speed sets how many rise from the foot of the screen
    const y = window.scrollY, dy = y - lastScroll; lastScroll = y;
    scrollV = lerp(scrollV, Math.max(0, dy) / Math.max(dt, 1 / 120), 0.25);
    spawnAcc += Math.min(10, scrollV * dt * 0.05);
    while (spawnAcc >= 1) { spawnAcc -= 1; air.spawnEmber(Math.random() * W, H + 8, 0.8 + Math.min(1.6, scrollV / 1500)); }

    const hr = mCanvas.getBoundingClientRect();
    const heroOn = hr.bottom > 0 && hr.top < H;
    const dis = clamp(-hr.top / (hr.height * 0.8));
    // a few embers drift up off the hot bar while the hero is on screen
    if (heroOn && dis < 0.6) {
      idleAcc += dt * (phone ? 1.5 : 2.5);
      while (idleAcc >= 1) {
        idleAcc -= 1;
        const s = stageRect(stageEl);
        air.spawnEmber(s.x + s.w * (0.35 + Math.random() * 0.4), s.y + s.h * (0.55 + Math.random() * 0.2), 0.45);
      }
    }

    // the swing
    swing.t += dt;
    if (swing.phase === 'build' && build > 2.1) { swing.phase = 'rest'; swing.t = 0; swing.next = 1.4; }
    if (swing.phase === 'rest') { swing.angle = 0; if (swing.t > swing.next && heroOn && dis < 0.3) { swing.phase = 'windup'; swing.t = 0; } }
    if (swing.phase === 'windup') {
      const k = clamp(swing.t / 0.5);
      swing.angle = -0.14 * easeInOut3(k);
      if (k >= 1) { swing.phase = 'down'; swing.t = 0; }
    }
    if (swing.phase === 'down') {
      const k = clamp(swing.t / 0.2);
      swing.angle = lerp(-0.14, forge.impact, k * k);
      dip = k * 0.6;
      if (k >= 1) { swing.phase = 'hold'; swing.t = 0; heat = 1; ring = 0; dip = 1; forge.spawnSparks(phone ? 70 : 120); }
    }
    if (swing.phase === 'hold') { swing.angle = forge.impact; if (swing.t > 0.14) { swing.phase = 'up'; swing.t = 0; } }
    if (swing.phase === 'up') {
      const k = clamp(swing.t / 1.15);
      swing.angle = lerp(forge.impact, 0, easeInOut3(k));
      dip = 1 - easeOut3(k);
      if (k >= 1) { swing.phase = 'rest'; swing.t = 0; swing.next = 6 + Math.random() * 2; dip = 0; }
    }
    heat = Math.max(0, heat - dt * 1.6);
    ring = Math.min(1, ring + dt * 1.4);

    ptr.x = lerp(ptr.x, ptr.tx, 0.12); ptr.y = lerp(ptr.y, ptr.ty, 0.12); ptr.s = lerp(ptr.s, ptr.ts, 0.08);
    forge.step(dt);
    air.step(dt);

    if (heroOn) {
      // every rect in the hero canvas's own coordinates
      const st = stageRect(stageEl);
      const stage = { x: st.x - hr.left, y: st.y - hr.top, w: st.w, h: st.h };
      let align = null;
      if (W >= 1024 && h1) align = { strikeY: h1.getBoundingClientRect().bottom - 6 - hr.top };
      if (facts && W >= 1024) {
        const f = facts.getBoundingClientRect();
        if (f.height) stage.h = Math.max(200, Math.min(stage.h, f.top - hr.top - 28 - stage.y));
      }
      forge.draw({
        W: HW, H: HH, dpr, stage, align, dis,
        yaw: ptr.x * ptr.s * 0.05, swing: swing.angle, build, heat, ring, time, dip,
        ptr: [ptr.x, ptr.y, ptr.s], ptrR: 80,
      });
    }
    air.draw({ W, H, dpr, stage: null });
    if (!ready && build > 0.05) {
      ready = true;
      root.classList.add('forge-live');
    }
    return heroOn || air.embers.length > 0 || forge.sparks.length > 0 || scrollV > 5;
  }

  function loop(now) {
    if (paused || document.hidden) { running = false; return; }
    running = true;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const more = frame(dt);
    if (more) requestAnimationFrame(loop);
    else running = false;
  }
  function wake() { if (!running && !paused && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
  addEventListener('scroll', wake, { passive: true });
  document.addEventListener('visibilitychange', wake);
  reduced.addEventListener?.('change', () => { if (reduced.matches) { paused = true; root.classList.remove('forge-live'); } });
  wake();
  return forge;
}

// one still frame of the maker at rest, for the hero's poster image
export function renderPoster(canvas, stage, align, pose = {}) {
  const W = canvas.clientWidth, H = canvas.clientHeight;
  canvas.width = W; canvas.height = H;
  const forge = createForge(canvas, { scale: 1, dpr: 1 });
  if (pose.impact) forge.spawnSparks(0);
  forge.draw({ W, H, dpr: 1, stage, align, dis: 0, yaw: 0, swing: pose.impact ? forge.impact : 0, build: 99, heat: pose.impact ? 1 : 0, ring: 1, time: 0, dip: pose.impact ? 1 : 0, ptr: [0, 0, 0], ptrR: 80 });
}

if (typeof document !== 'undefined' && !document.documentElement.hasAttribute('data-forge-poster')) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
}
export { buildScene };
