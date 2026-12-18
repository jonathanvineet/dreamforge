// The instant upload price (src/lib/printEstimate.ts), which replaced the remote slicer API. Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { estimatePrint, fitsBed, measureGeometry } from '../src/lib/printEstimate.ts';

/** A box's triangles as three.js would hand them over (Z up, outward normals unless `flip`). */
function box(x: number, y: number, z: number, flip = false) {
  const v = [[0, 0, 0], [x, 0, 0], [x, y, 0], [0, y, 0], [0, 0, z], [x, 0, z], [x, y, z], [0, y, z]];
  const faces = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]];
  const pts = faces.flatMap(f => (flip ? [...f].reverse() : f).map(i => v[i]));
  return { count: pts.length, getX: (i: number) => pts[i][0], getY: (i: number) => pts[i][1], getZ: (i: number) => pts[i][2] } as never;
}
const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b}`);

test('measures a 20 mm cube exactly', () => {
  const g = measureGeometry(box(20, 20, 20));
  near(g.volume, 8000);
  near(g.height, 20);
  near(g.sideArea, 1600);
  near(g.topArea, 400);
  near(g.bottomArea, 400);
  near(g.bedArea, 400);
  near(g.supportVolume, 0);
});

test('a mesh with inverted normals measures the same', () => {
  assert.deepEqual(measureGeometry(box(30, 10, 15, true)), measureGeometry(box(30, 10, 15)));
});

test('a 20 mm cube at 20% / 0.20 mm costs what the rates say', () => {
  const e = estimatePrint(measureGeometry(box(20, 20, 20)), 20, '0.20mm', 0, 'black');
  assert.ok(e.grams >= 3 && e.grams <= 8, `grams ${e.grams}`);
  assert.ok(e.hours > 0.1 && e.hours < 1, `hours ${e.hours}`);
  // unit = grams × 6.5 + hours × 25 + 75 handling (hours rounded for display, so allow ₹1)
  assert.ok(Math.abs(e.unit - (e.grams * 6.5 + e.hours * 25 + 75)) <= 1, `unit ${e.unit}`);
  assert.match(e.printTime, /^~\d+ (min|h)/);
});

test('more infill, a bigger model or finer layers never cost less', () => {
  const cube = measureGeometry(box(40, 40, 40));
  const at = (infill: number, layer: '0.12mm' | '0.20mm' | '0.28mm' = '0.20mm', g = cube) => estimatePrint(g, infill, layer, 0, 'black');
  for (const [lo, hi] of [[15, 20], [20, 50], [50, 100]]) {
    assert.ok(at(hi).grams > at(lo).grams, `${hi}% heavier than ${lo}%`);
    assert.ok(at(hi).unit > at(lo).unit, `${hi}% dearer than ${lo}%`);
  }
  assert.ok(at(20, '0.12mm').hours > at(20, '0.20mm').hours, 'fine layers take longer');
  assert.ok(at(20, '0.20mm').hours > at(20, '0.28mm').hours, 'draft layers are quicker');
  assert.ok(at(20, '0.20mm', measureGeometry(box(80, 80, 80))).unit > at(20).unit, 'bigger costs more');
});

test('finish fee and custom colour are added on top', () => {
  const g = measureGeometry(box(20, 20, 20));
  const base = estimatePrint(g, 20, '0.20mm', 0, 'black').unit;
  assert.equal(estimatePrint(g, 20, '0.20mm', 150, 'black').unit, base + 150);
  assert.equal(estimatePrint(g, 20, '0.20mm', 0, 'special').unit, base + 60);
  assert.equal(estimatePrint(g, 20, '0.20mm', 0, 'white').unit, base);
});

test('a tiny part still costs at least a gram and the handling fee', () => {
  const e = estimatePrint(measureGeometry(box(1, 1, 1)), 15, '0.28mm', 0, 'black');
  assert.ok(e.grams >= 1);
  assert.ok(e.unit >= 75 + 6.5);
});

test('fits the Ender-5 Pro bed (220 × 220 × 300), in either orientation', () => {
  assert.ok(fitsBed(220, 220, 300));
  assert.ok(fitsBed(100, 200, 50));
  assert.ok(!fitsBed(221, 10, 10));
  assert.ok(!fitsBed(10, 221, 10));
  assert.ok(!fitsBed(100, 100, 301));
});
