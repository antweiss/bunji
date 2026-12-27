import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openDatabase } from '../db.js';
import { createScheduler } from '../scheduling.js';
import { utcToZoned, zonedToUtc } from '../time.js';

const TZ = 'Asia/Jerusalem';
const NOW = zonedToUtc('2027-03-07', '07:00', TZ); // a Sunday, before opening
const DATE = '2027-03-09';

function setup({ connected = false } = {}) {
  const db = openDatabase(':memory:');
  const clock = { now: NOW };
  const sent = [];
  const written = new Map();
  const calendar = {
    isConnected: () => connected,
    insert: async e => { written.set(e.id, e); return e.id; },
    remove: async id => { written.delete(id); }
  };
  const notifier = { admin: (text, buttons) => sent.push({ text, buttons }), user() {}, calendarProblem() {} };
  const scheduler = createScheduler({ db, calendar, notifier, timeZone: TZ, now: () => clock.now });
  const user = (name, role = 'renter') => {
    const u = { id: randomUUID(), name, role, email: `${name}@example.com` };
    db.prepare('INSERT INTO users (id, email, name, role, created_at) VALUES (?, ?, ?, ?, 0)')
      .run(u.id, u.email, name, role);
    return u;
  };
  return { db, clock, sent, written, scheduler, dana: user('dana'), noa: user('noa'), boss: user('boss', 'admin') };
}

const slot = (time, duration = 60, date = DATE) => ({ date, time, duration });
const fails = code => error => error.code === code;

test('durations are at least an hour, then in half hours', async () => {
  const { scheduler, dana } = setup();
  for (const duration of [30, 45, 75, 100]) {
    await assert.rejects(scheduler.book(dana, slot('09:00', duration)), fails('invalid_duration'));
  }
  await scheduler.book(dana, slot('09:00', 90));
});

test('10 minute break between different renters, none for the same renter', async () => {
  const { scheduler, dana, noa } = setup();
  await scheduler.book(dana, slot('10:00'));
  await assert.rejects(scheduler.book(noa, slot('11:00')), fails('slot_taken'));
  await assert.rejects(scheduler.book(noa, slot('09:00')), fails('slot_taken'));
  const forNoa = await scheduler.availableSlots(noa, DATE, 60);
  assert.ok(forNoa.includes('11:10') && forNoa.includes('08:30') && !forNoa.includes('09:00'));
  await scheduler.book(noa, slot('11:10'));
  await scheduler.book(dana, slot('09:00'));
});

test('opening hours, past times and closed days', async () => {
  const { scheduler, dana } = setup();
  await assert.rejects(scheduler.book(dana, slot('20:30')), fails('slot_taken'));
  await assert.rejects(scheduler.book(dana, slot('09:00', 60, '2027-03-13')), fails('slot_taken')); // Saturday
  await assert.rejects(scheduler.book(dana, slot('09:00', 60, '2027-03-01')), fails('slot_taken')); // past
});

test('two simultaneous requests cannot take the same slot', async () => {
  const { scheduler, dana, noa } = setup();
  const results = await Promise.allSettled([scheduler.book(dana, slot('10:00')), scheduler.book(noa, slot('10:00'))]);
  assert.deepEqual(results.map(r => r.status).sort(), ['fulfilled', 'rejected']);
});

test('renters can cancel until 24 hours before; admin any time', async () => {
  const { scheduler, clock, dana, noa, boss } = setup();
  const booking = await scheduler.book(dana, slot('10:00'));
  assert.throws(() => scheduler.cancelBooking(noa, booking.id), fails('not_found'));
  clock.now = booking.start_ts - 24 * 3_600_000 + 60_000;
  assert.throws(() => scheduler.cancelBooking(dana, booking.id), fails('too_late_to_cancel'));
  scheduler.cancelBooking(boss, booking.id);
  const second = await scheduler.book(dana, slot('10:00'));
  clock.now = second.start_ts - 24 * 3_600_000;
  scheduler.cancelBooking(dana, second.id);
});

test('recurring needs approval, holds its slots and keeps wall-clock time across DST', async () => {
  const { scheduler, sent, written, db, dana, noa } = setup({ connected: true });
  const series = await scheduler.requestSeries(dana, { ...slot('10:00'), intervalWeeks: 1, occurrences: 5 });
  assert.equal(sent.at(-1).buttons.length, 2);
  await scheduler.syncCalendar();
  assert.equal(written.size, 0);
  await assert.rejects(scheduler.book(noa, slot('10:00', 60, '2027-03-16')), fails('slot_taken'));
  await scheduler.approveSeries(series.id);
  await scheduler.syncCalendar();
  assert.equal(written.size, 5);
  const starts = db.prepare('SELECT start_ts FROM bookings ORDER BY start_ts').all();
  assert.ok(starts.every(b => utcToZoned(b.start_ts, TZ).time === '10:00'));
  await assert.rejects(scheduler.approveSeries(series.id), fails('already_decided'));
});

test('recurring request lists the unavailable dates; rejection frees the slots', async () => {
  const { scheduler, dana, noa } = setup();
  await scheduler.book(noa, slot('10:00', 60, '2027-03-16'));
  const request = { ...slot('10:00'), intervalWeeks: 1, occurrences: 3 };
  await assert.rejects(scheduler.requestSeries(dana, request), e => e.details.join() === '2027-03-16');
  const series = await scheduler.requestSeries(dana, { ...request, intervalWeeks: 2 });
  scheduler.rejectSeries(series.id);
  await scheduler.book(noa, slot('10:00'));
});

test('cancelling a series keeps the date that is less than 24 hours away', async () => {
  const { scheduler, clock, dana } = setup();
  const series = await scheduler.requestSeries(dana, { ...slot('10:00'), intervalWeeks: 1, occurrences: 3 });
  await scheduler.approveSeries(series.id);
  clock.now = zonedToUtc('2027-03-09', '08:00', TZ);
  assert.equal(scheduler.cancelSeries(dana, series.id).cancelled, 2);
  assert.equal(scheduler.listBookings(dana).length, 1);
});

test('the calendar is write-only: connecting it never blocks the room, and renters are invited', async () => {
  // The fake calendar has no way to read events, so any attempt would fail this test.
  const { scheduler, written, dana } = setup({ connected: true });
  assert.ok((await scheduler.availableSlots(dana, DATE, 60)).includes('12:00'));
  await scheduler.book(dana, slot('12:00'));
  await scheduler.syncCalendar();
  assert.deepEqual([...written.values()].map(e => e.attendee), ['dana@example.com']);
});

test('renters do not see who else booked', async () => {
  const { scheduler, dana, noa, boss } = setup();
  await scheduler.book(dana, slot('10:00'));
  assert.equal((await scheduler.daySchedule(noa, DATE))[0].name, null);
  assert.equal((await scheduler.daySchedule(boss, DATE))[0].name, 'dana');
});

test('only an admin can book for someone else or block a time', async () => {
  const { scheduler, dana, noa, boss } = setup();
  await assert.rejects(scheduler.book(dana, { ...slot('10:00'), userId: noa.id }), fails('forbidden'));
  await assert.rejects(scheduler.book(dana, { ...slot('10:00'), block: true }), fails('forbidden'));
  await assert.rejects(scheduler.availableSlots(dana, DATE, 60, { block: true }), fails('forbidden'));
  await assert.rejects(scheduler.book(boss, { ...slot('10:00'), userId: 'nobody' }), fails('invalid_user'));
});

test('a booking made for a renter belongs to them', async () => {
  const { scheduler, sent, dana, noa, boss } = setup();
  await scheduler.book(boss, { ...slot('10:00'), userId: dana.id });
  assert.equal(scheduler.listBookings(dana).length, 1);
  assert.equal(scheduler.listBookings(boss).length, 0);
  assert.match(sent.at(-1).text, /dana \(added by boss\)/);
  await assert.rejects(scheduler.book(noa, slot('11:00')), fails('slot_taken')); // break applies
  scheduler.cancelBooking(dana, scheduler.listBookings(dana)[0].id);
});

test('a blocked time needs no break, is labelled, and renters cannot cancel it', async () => {
  const { scheduler, written, dana, boss } = setup({ connected: true });
  const block = await scheduler.book(boss, { ...slot('10:00'), block: true });
  await assert.rejects(scheduler.book(dana, slot('10:00')), fails('slot_taken'));
  await scheduler.book(dana, slot('11:00'));
  await scheduler.book(dana, slot('09:00'));
  const [entry] = (await scheduler.daySchedule(dana, DATE)).filter(b => b.blocked);
  assert.equal(entry.name, null);
  assert.equal(scheduler.listBookings(boss).length, 0);
  assert.equal(scheduler.listBookings(boss, { all: true }).filter(b => b.blocked).length, 1);
  await scheduler.syncCalendar();
  assert.equal(written.get(block.id.replaceAll('-', '')).attendee, null);
  assert.throws(() => scheduler.cancelBooking(dana, block.id), fails('not_found'));
  scheduler.cancelBooking(boss, block.id);
});

test("an admin's recurring block or booking needs no approval", async () => {
  const { scheduler, dana, boss } = setup();
  const weekly = { intervalWeeks: 1, occurrences: 3 };
  await scheduler.requestSeries(boss, { ...slot('10:00'), ...weekly, block: true });
  await scheduler.requestSeries(boss, { ...slot('14:00'), ...weekly, userId: dana.id });
  assert.equal(scheduler.listPendingSeries().length, 0);
  assert.deepEqual(scheduler.listBookings(dana).map(b => b.status), ['confirmed', 'confirmed', 'confirmed']);
});
