// "Let our team decide" wording in the cart (src/lib/cart.ts). Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { cartPrintDetails, teamPicksText, type CartItem } from '../src/lib/cart.ts';

const line = (over: Partial<CartItem> = {}): CartItem => ({
  productId: 'x', title: 'part.stl', image: null, category: 'Custom printing', basePrice: 0, dimensions: null, quantity: 1,
  filamentColor: 'grey', specialColorNote: '', layerHeight: '0.20mm', postFinish: 'Hand-Sanded & Smoothed', lineTotal: 0,
  custom: { kind: 'model', filename: 'part.stl', bytes: 1, infill: 20, estimateUnit: 100, source: 'browser' }, ...over,
});

test('team picks, in plain words and a fixed order', () => {
  assert.equal(teamPicksText(undefined), '');
  assert.equal(teamPicksText([]), '');
  assert.equal(teamPicksText(['finish']), 'Team picks finish');
  assert.equal(teamPicksText(['finish', 'colour']), 'Team picks colour and finish');
  assert.equal(teamPicksText(['layer', 'finish', 'infill', 'colour']), 'Team picks colour, infill, layer height and finish');
});

test('the cart line never shows a house default as if the customer chose it', () => {
  assert.equal(cartPrintDetails(line()), 'grey · Hand-Sanded & Smoothed');
  const all = line({ custom: { kind: 'model', filename: 'p', bytes: 1, infill: 20, estimateUnit: 1, source: 'browser', team: ['colour', 'infill', 'layer', 'finish'] } });
  assert.equal(cartPrintDetails(all), 'Team picks colour, infill, layer height and finish');
  const some = line({ custom: { kind: 'model', filename: 'p', bytes: 1, infill: 20, estimateUnit: 1, source: 'browser', team: ['colour'] } });
  assert.equal(cartPrintDetails(some), 'Hand-Sanded & Smoothed · Team picks colour'); // their own finish stays
});

test('design ideas: colour can be left to the team', () => {
  assert.equal(cartPrintDetails(line({ custom: { kind: 'design', brief: 'a router mount for the wall', size: '', team: ['colour'] } })), 'Team picks colour');
  assert.equal(cartPrintDetails(line({ filamentColor: 'special', specialColorNote: 'teal', custom: { kind: 'design', brief: 'a router mount for the wall', size: '' } })), 'Custom colour · teal');
});

test('shop items are unchanged', () => {
  assert.equal(cartPrintDetails(line({ custom: undefined, filamentColor: 'as_shown' })), 'As pictured');
  assert.equal(cartPrintDetails(line({ custom: undefined, filamentColor: 'black', postFinish: 'Standard Raw Print' })), 'black · Raw finish');
});

test('any photo is taken, whatever the phone calls it', async () => {
  const { isPhoto, photoFilename } = await import('../src/lib/cart.ts');
  for (const [name, type] of [['IMG_0042.HEIC', ''], ['scan.jfif', 'image/jpeg'], ['x.avif', 'image/avif'], ['image', 'image/png'], ['a.gif', 'image/gif'], ['Photo.TIFF', '']])
    assert.ok(isPhoto({ name, type }), name);
  assert.ok(!isPhoto({ name: 'drawing.pdf', type: 'application/pdf' }));
  assert.equal(photoFilename('IMG_0042.HEIC', '', true), 'IMG_0042.jpg');   // shrunk to JPEG
  assert.equal(photoFilename('IMG_0042.HEIC', '', false), 'IMG_0042.heic'); // sent as it is
  assert.equal(photoFilename('image', 'image/png', false), 'image.png');     // no extension: from its type
  assert.equal(photoFilename('weird.xyz', 'image/x-new', false), 'weird.jpg');
});
