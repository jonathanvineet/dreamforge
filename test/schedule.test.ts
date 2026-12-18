// Queue-based ready dates and "need it by" checks (src/lib/schedule.ts). Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, checkDates, estimate, fits, istDay, queueFromRows, schedule, type QueueOrder } from '../src/lib/schedule.ts';

// 19 Dec 2026, 09:30 in India. Printer runs 24 h/day, ready = 1 day after it comes off the printer.
const NOW = Date.parse('2026-12-19T04:00:00Z');
const TODAY = '2026-12-19';
const placed = (daysAgo: number) => new Date(NOW - daysAgo * 86_400_000).toISOString();
const order = (id: string, hours: number, extra: Partial<QueueOrder> = {}): QueueOrder => ({ id, hours, created: placed(0), ...extra });

test('India dates and day maths', () => {
  assert.equal(istDay(NOW), TODAY);
  assert.equal(istDay('2026-12-19T19:00:00Z'), '2026-12-20'); // 00:30 IST next day
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
});

test('an empty queue: a short print is ready tomorrow', () => {
  const e = estimate([], 3, NOW);
  assert.equal(e.ready, '2026-12-20');
  assert.equal(e.earliestDue, '2026-12-20');
  assert.equal(e.ahead, 0);
  assert.equal(e.hoursAhead, 0);
});

test('wait time grows with the hours already queued', () => {
  const queue = [order('a', 24), order('b', 24), order('c', 24)]; // 3 full days of printing
  const e = estimate(queue, 2, NOW);
  assert.equal(e.ahead, 3);
  assert.equal(e.hoursAhead, 72);
  assert.equal(e.ready, '2026-12-23'); // off the printer 22 Dec ~11:30 IST, +1 day
});

test('unknown print times count as a few hours, not zero', () => {
  assert.ok(estimate([order('a', 0), order('b', 0)], 1, NOW).hoursAhead > 0);
});

test('the print on the printer always stays first', () => {
  const plan = schedule([order('urgent', 5, { due: addDays(TODAY, 1) }), order('running', 10, { printing: true, created: placed(9) })], NOW);
  assert.deepEqual(plan.map((s) => s.id), ['running', 'urgent']);
});

test('a "need it by" date jumps flexible orders that have time to spare', () => {
  const queue = [order('flex1', 20), order('flex2', 20)];
  const plan = schedule([...queue, order('deadline', 5, { due: '2026-12-21' })], NOW);
  assert.equal(plan[0].id, 'deadline');
  assert.ok(plan.every((s) => !s.late));
  assert.equal(estimate(queue, 5, NOW).earliestDue, '2026-12-20'); // they can still be moved back
});

test('flexible orders are never starved: once near their limit they hold their place', () => {
  // placed 6 days ago with no date: its soft deadline (7 days) is tomorrow, so it can't be moved back any more.
  const old = order('old', 20, { created: placed(6) });
  const plan = schedule([old, order('new', 5, { due: addDays(TODAY, 3) })], NOW);
  assert.equal(plan[0].id, 'old');
});

test('two deadlines: the earlier one prints first, first come first served on a tie', () => {
  const plan = schedule([
    order('late', 5, { due: '2026-12-28' }), order('soon-b', 5, { due: '2026-12-22', created: placed(1) }),
    order('soon-a', 5, { due: '2026-12-22', created: placed(2) }),
  ], NOW);
  assert.deepEqual(plan.map((s) => s.id), ['soon-a', 'soon-b', 'late']);
});

test('a date is only offered when every other promise still holds', () => {
  const queue = [order('hard', 30, { due: '2026-12-21' })]; // just makes 21 Dec on its own
  const e = estimate(queue, 10, NOW);
  assert.ok(e.earliestDue > '2026-12-21', e.earliestDue);
  assert.ok(!fits(queue, order('me', 10, { due: '2026-12-21' }), NOW));
  assert.ok(fits(queue, order('me', 10, { due: e.earliestDue }), NOW));
});

test('"deliver no earlier than" waits for its day and stays flexible until then', () => {
  const plan = schedule([order('away', 2, { earliest: '2026-12-30' }), order('normal', 30)], NOW);
  assert.equal(plan[0].id, 'normal'); // soft deadline 30 Dec, so it gives way
  assert.equal(plan.find((s) => s.id === 'away')!.ready, '2026-12-30');
  assert.equal(estimate([], 2, NOW, '2026-12-30').ready, '2026-12-30');
  assert.equal(estimate([], 2, NOW, '2026-12-30').earliestDue, '2026-12-30');
});

test('checkout date checks', () => {
  const busy = [order('hard', 30, { due: '2026-12-21' })];
  assert.equal(checkDates([], 3, null, null, NOW), '');
  assert.equal(checkDates([], 3, '2026-12-24', null, NOW), '');
  assert.equal(checkDates([], 3, '2026-12-24', '2026-12-22', NOW), '');
  assert.match(checkDates([], 3, TODAY, null, NOW), /between tomorrow/);
  assert.match(checkDates([], 3, '2027-06-01', null, NOW), /three months/);
  assert.match(checkDates([], 3, '2026-02-30', null, NOW), /between tomorrow/);
  assert.match(checkDates([], 3, 'next week' as string, null, NOW), /between tomorrow/);
  assert.match(checkDates([], 3, '2026-12-22', '2026-12-24', NOW), /after the/);
  assert.match(checkDates(busy, 10, '2026-12-21', null, NOW), /soonest we can promise is/);
});

test('reads Supabase rows: only open, in-house orders count', () => {
  const q = queueFromRows([
    { id: '1', status: 'pending', print_hours: 3, created_at: placed(1), due_date: '2026-12-22', earliest_date: null },
    { id: '2', status: 'printing', print_hours: '5.5', created_at: placed(2) },
    { id: '3', status: 'delivered', print_hours: 9, created_at: placed(3) },
    { id: '4', status: 'pending', print_hours: 9, created_at: placed(3), is_outsourced: true },
    { id: '5', status: 'pending', print_hours: 0, created_at: placed(3), order_mode: 'enquiry' },
  ]);
  assert.deepEqual(q.map((o) => o.id), ['1', '2']);
  assert.equal(q[0].due, '2026-12-22');
  assert.equal(q[1].hours, 5.5);
  assert.equal(q[1].printing, true);
});
