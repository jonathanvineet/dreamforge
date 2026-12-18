// Checkout's WhatsApp number check. Run: node --test test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { formatMobile, mobileDigits } from '../src/lib/phone.ts';

test('accepts a 10-digit mobile number however people type it', () => {
  for (const typed of [
    '9876543210', '98765 43210', '98765-43210', '987.654.3210', '(98765) 43210', '  9876543210  ',
    '+91 98765 43210', '+919876543210', '+91-98765-43210', '+91 (98765) 43210',
    '919876543210', '91 98765 43210', '09876543210', '0 98765 43210',
  ]) assert.equal(mobileDigits(typed), '9876543210', typed);
});

test('every mobile series 6-9 is a valid start', () => {
  for (const first of ['6', '7', '8', '9']) assert.equal(mobileDigits(`${first}123456789`), `${first}123456789`);
});

test('stores one tidy form, so Batsy can WhatsApp it', () => {
  assert.equal(formatMobile('09876543210'), '+91 98765 43210');
  assert.equal(formatMobile('+91 98765-43210'), '+91 98765 43210');
  assert.equal(formatMobile('7000000001'), '+91 70000 00001');
});

test('refuses numbers that are too short or too long', () => {
  for (const typed of ['', '   ', '98765', '987654321', '98765 4321', '98765432100', '9876543210 1', '919876543', '9198765432100', '009876543210'])
    assert.equal(mobileDigits(typed), null, JSON.stringify(typed));
});

test('refuses numbers that are not mobiles (landlines, 0-5 starts)', () => {
  for (const typed of ['0442345678', '044 2345 6789', '1234567890', '5123456789', '0123456789', '+91 5123456789', '+91 0442345678'])
    assert.equal(mobileDigits(typed), null, typed);
});

test('refuses letters, other countries and stray symbols', () => {
  for (const typed of ['98765 4321O', 'ninetyeight', 'abc9876543210', '+1 415 555 0123', '+44 7911 123456', '+971 50 123 4567',
    '98765+43210', '++919876543210', '+91 98765 43210 ext 2', '98765/43210', '98765_43210', '#9876543210'])
    assert.equal(mobileDigits(typed), null, typed);
});

test('a missing value is just invalid, never a crash', () => {
  assert.equal(mobileDigits(undefined as unknown as string), null);
  assert.equal(mobileDigits(null as unknown as string), null);
  assert.equal(formatMobile(undefined as unknown as string), null);
});
