// Packing uploads in the browser (src/lib/packFile.ts). Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { asciiStlToBinary, gunzip, isGzip, packModel } from '../src/lib/packFile.ts';

const tri = (n: number) => `  facet normal 0 0 ${n}\n    outer loop\n      vertex 0 0 0\n      vertex 1.5 0 0\n      vertex 0 2.25e1 -3\n    endloop\n  endfacet\n`;
const asciiStl = (count: number) => `solid part\n${Array.from({ length: count }, (_, i) => tri(i % 2 ? 1 : -1)).join('')}endsolid part\n`;

test('ASCII STL becomes binary STL with the same triangles', () => {
  const bin = asciiStlToBinary(asciiStl(3))!;
  assert.equal(bin.length, 84 + 3 * 50);
  const v = new DataView(bin.buffer);
  assert.equal(v.getUint32(80, true), 3);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => v.getFloat32(84 + 50 + i * 4, true)), [0, 0, 1, 0, 0, 0, 1.5, 0, 0, 0, 22.5, -3]);
});

test('text that is not a clean ASCII STL is left alone', () => {
  assert.equal(asciiStlToBinary('hello'), null);
  assert.equal(asciiStlToBinary('solid x\n facet normal 0 0 1\n outer loop\n vertex 0 0 0\n endloop\n endfacet\nendsolid'), null); // 1 vertex: broken
});

test('a model is packed much smaller and unpacks to the same STL', async () => {
  const text = asciiStl(20_000);
  const file = new File([text], 'Bracket.STL');
  const packed = await packModel(file);
  assert.equal(packed.how, 'gzip');
  assert.ok(packed.bytes < file.size / 10, `${packed.bytes} vs ${file.size}`);
  assert.ok(isGzip(new Uint8Array(await packed.blob.slice(0, 2).arrayBuffer())));
  const back = new Uint8Array(await (await gunzip(packed.blob)).arrayBuffer());
  assert.deepEqual(back, asciiStlToBinary(text));
});

test('OBJ and STEP are gzipped losslessly; 3MF is sent as it is', async () => {
  const obj = new File([Array.from({ length: 5000 }, (_, i) => `v ${i} ${i * 2} ${i * 3}\n`).join('')], 'a.obj');
  const p = await packModel(obj);
  assert.equal(p.how, 'gzip');
  assert.equal(await (await gunzip(p.blob)).text(), await obj.text());
  const threeMf = new File([new Uint8Array([0x50, 0x4b, 3, 4, 1, 2, 3])], 'a.3mf');
  assert.equal((await packModel(threeMf)).how, 'as-is');
});

test('never bigger than the original', async () => {
  const random = new Uint8Array(4096).map(() => Math.floor(Math.random() * 256));
  const p = await packModel(new File([random], 'noise.stl'));
  assert.ok(p.bytes <= 4096);
});
