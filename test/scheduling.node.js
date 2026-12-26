import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openDatabase } from '../db.js';
import { createScheduler } from '../scheduling.js';
import { utcToZoned, zonedToUtc } from '../time.js';

const TZ = 'Asia/Jerusalem';
const NOW = zonedToUtc('2027-03-07', '07:00', TZ); // a Sunday, before opening
const DATE = '2027-03-09';

function setup({ connected = false, events = [], failing = false } = {}) {
  const db = openDatabase(':memory:');
  const clock = { now: NOW };
  const sent = [];
  const written = new Map();
  const calendar = {
    isConnected: () => connected,
    listEvents: async () => { if (failing) throw new Error('boom'); return events; },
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
  const forNoa = await scheduler.availableSlots(noa.id, DATE, 60);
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

test('manual calendar events block the room; a calendar outage refuses bookings', async () => {
  const events = [{ id: 'manual', start: zonedToUtc(DATE, '12:00', TZ), end: zonedToUtc(DATE, '13:00', TZ) }];
  const { scheduler, dana } = setup({ connected: true, events });
  await assert.rejects(scheduler.book(dana, slot('12:00')), fails('slot_taken'));
  await assert.rejects(scheduler.book(dana, slot('13:00')), fails('slot_taken'));
  await scheduler.book(dana, slot('13:10'));
  const broken = setup({ connected: true, failing: true });
  await assert.rejects(broken.scheduler.book(broken.dana, slot('10:00')), fails('calendar_unavailable'));
});

test('renters do not see who else booked', async () => {
  const { scheduler, dana, noa, boss } = setup();
  await scheduler.book(dana, slot('10:00'));
  assert.equal((await scheduler.daySchedule(noa, DATE))[0].name, null);
  assert.equal((await scheduler.daySchedule(boss, DATE))[0].name, 'dana');
});
