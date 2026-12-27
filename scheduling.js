// The clinic's booking rules. Everything that decides "may this be booked or cancelled" lives here.
import { randomUUID } from 'crypto';
import { DEFAULT_HOURS, settingsStore } from './db.js';
import { addDays, isDate, isTime, utcToZoned, weekday, zonedToUtc } from './time.js';

const MINUTE = 60_000;

export const RULES = {
  minDuration: 60,
  durationStep: 30,
  maxDuration: 12 * 60,
  startStep: 30,
  breakMinutes: 10,
  cancelNoticeHours: 24,
  maxAdvanceDays: 90,
  maxOccurrences: 26
};

export class BookingError extends Error {
  constructor(code, status = 400, details) {
    super(code);
    Object.assign(this, { code, status, details });
  }
}

export function createScheduler({ db, calendar, notifier, timeZone, now = Date.now }) {
  const settings = settingsStore(db);
  const gap = RULES.breakMinutes * MINUTE;

  const local = ts => utcToZoned(ts, timeZone);
  const when = b => `${local(b.start_ts).date} ${local(b.start_ts).time}-${local(b.end_ts).time}`;
  const getHours = () => settings.get('hours', DEFAULT_HOURS);
  const getUser = id => db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  const getBooking = id => db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
  const getSeries = id => db.prepare('SELECT * FROM series WHERE id = ?').get(id);
  const seriesBookings = id => db.prepare('SELECT * FROM bookings WHERE series_id = ? ORDER BY start_ts').all(id);

  function setHours(hours) {
    const valid = Array.isArray(hours) && hours.length === 7 && hours.every(h =>
      h === null || (isTime(h?.start) && isTime(h?.end) && h.start < h.end));
    if (!valid) throw new BookingError('invalid_hours');
    settings.set('hours', hours.map(h => h && { start: h.start, end: h.end }));
  }

  // --- Google Calendar -------------------------------------------------------------------------

  // The app only writes to the calendar. Availability comes from the app's own bookings, so nothing
  // else in that calendar blocks the room or is shown to anyone.

  // All calendar writes go through one queue, so a failed or overlapping write is simply retried.
  let syncQueue = Promise.resolve();
  function syncCalendar() {
    syncQueue = syncQueue.then(runSync).catch(error => {
      console.error('Calendar sync failed:', error.message);
      notifier.calendarProblem(error.message);
    });
    return syncQueue;
  }

  async function runSync() {
    if (!calendar.isConnected()) return;
    const failures = [];
    // One failing write must not block the others.
    const attempt = write => write().catch(error => failures.push(error));

    const stale = db.prepare(`SELECT * FROM bookings
      WHERE status = 'cancelled' AND calendar_event_id IS NOT NULL`).all();
    for (const b of stale) {
      await attempt(async () => {
        await calendar.remove(b.calendar_event_id);
        db.prepare('UPDATE bookings SET calendar_event_id = NULL WHERE id = ?').run(b.id);
      });
    }
    const missing = db.prepare(`SELECT * FROM bookings
      WHERE status = 'confirmed' AND calendar_event_id IS NULL AND end_ts > ?`).all(now());
    for (const b of missing) {
      const user = getUser(b.user_id);
      await attempt(async () => {
        const eventId = await calendar.insert({
          id: b.id.replaceAll('-', ''), // fixed id, so a retry cannot create a duplicate
          summary: b.blocked ? 'Clinic: not available' : `Clinic: ${user.name}`,
          start: b.start_ts,
          end: b.end_ts,
          timeZone,
          attendee: b.blocked ? null : user.email
        });
        db.prepare('UPDATE bookings SET calendar_event_id = ? WHERE id = ?').run(eventId, b.id);
      });
    }
    if (failures.length) throw failures[0];
  }

  // --- Availability ----------------------------------------------------------------------------

  function internalBusy(from, to, ignoreSeries = null) {
    return db.prepare(`SELECT * FROM bookings
      WHERE status IN ('pending', 'confirmed') AND end_ts > ? AND start_ts < ?
      AND (? IS NULL OR series_id IS NOT ?)`).all(from - gap, to + gap, ignoreSeries, ignoreSeries);
  }

  // The break applies between different renters only; a blocked time is not a renter.
  const padding = (booking, userId, block) => block || booking.blocked || booking.user_id === userId ? 0 : gap;

  const conflicts = (start, end, userId, busy, block = false) => busy.some(b => {
    const pad = padding(b, userId, block);
    return start < b.end_ts + pad && end + pad > b.start_ts;
  });

  function dayBounds(date) {
    const hours = getHours()[weekday(date)];
    if (!hours) return null;
    return { open: zonedToUtc(date, hours.start, timeZone), close: zonedToUtc(date, hours.end, timeZone) };
  }

  function checkDuration(duration) {
    if (!Number.isInteger(duration) || duration < RULES.minDuration || duration > RULES.maxDuration ||
        (duration - RULES.minDuration) % RULES.durationStep !== 0) {
      throw new BookingError('invalid_duration');
    }
  }

  // Start times are every 30 minutes from opening, plus right after an earlier booking (and its break).
  function freeStarts(date, duration, userId, busy, block = false) {
    const bounds = dayBounds(date);
    if (!bounds) return [];
    const starts = new Set();
    for (let t = bounds.open; t < bounds.close; t += RULES.startStep * MINUTE) starts.add(t);
    for (const b of busy) {
      const next = b.end_ts + padding(b, userId, block);
      if (next >= bounds.open) starts.add(next);
    }
    const length = duration * MINUTE;
    return [...starts].sort((a, b) => a - b).filter(start =>
      start > now() && start + length <= bounds.close && !conflicts(start, start + length, userId, busy, block));
  }

  const withinAdvanceLimit = date => date <= addDays(local(now()).date, RULES.maxAdvanceDays);

  // Who a booking is for. Only an admin may book for someone else or block a time.
  function target(actor, { userId, block }) {
    if ((userId && userId !== actor.id) || block) {
      if (actor.role !== 'admin') throw new BookingError('forbidden', 403);
    }
    const owner = block || !userId ? actor : getUser(userId);
    if (!owner || owner.active === 0) throw new BookingError('invalid_user');
    return { owner, block: Boolean(block) };
  }

  async function availableSlots(actor, date, duration, options = {}) {
    const { owner, block } = target(actor, options);
    if (!isDate(date)) throw new BookingError('invalid_date');
    checkDuration(duration);
    const bounds = dayBounds(date);
    if (!bounds || !withinAdvanceLimit(date)) return [];
    const busy = internalBusy(bounds.open, bounds.close);
    return freeStarts(date, duration, owner.id, busy, block).map(start => local(start).time);
  }

  async function daySchedule(viewer, date) {
    if (!isDate(date)) throw new BookingError('invalid_date');
    const from = zonedToUtc(date, '00:00', timeZone);
    const to = zonedToUtc(addDays(date, 1), '00:00', timeZone);
    const busy = internalBusy(from, to);
    return busy.filter(b => b.end_ts > from && b.start_ts < to)
      .sort((a, b) => a.start_ts - b.start_ts)
      .map(b => {
        const mine = !b.blocked && b.user_id === viewer.id;
        return {
          start: local(b.start_ts).time,
          end: local(b.end_ts).time,
          mine,
          pending: b.status === 'pending',
          blocked: Boolean(b.blocked),
          // Renters see that the room is taken, not by whom.
          name: viewer.role === 'admin' && !b.blocked ? getUser(b.user_id).name : null
        };
      });
  }

  function insertBooking(userId, start, duration, status, { seriesId = null, block = false } = {}) {
    const id = randomUUID();
    db.prepare(`INSERT INTO bookings (id, user_id, series_id, start_ts, end_ts, status, blocked, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(id, userId, seriesId, start, start + duration * MINUTE, status, block ? 1 : 0, now());
    return getBooking(id);
  }

  function parseRequest({ date, time, duration }) {
    if (!isDate(date) || !isTime(time)) throw new BookingError('invalid_date');
    checkDuration(duration);
    if (!withinAdvanceLimit(date)) throw new BookingError('too_far_ahead');
    return { date, time, duration, start: zonedToUtc(date, time, timeZone) };
  }

  // --- Single bookings (confirmed immediately) -------------------------------------------------

  async function book(actor, request) {
    const { owner, block } = target(actor, request);
    const { date, duration, start } = parseRequest(request);
    // Check and insert in one synchronous transaction: two requests cannot take the same slot.
    const booking = db.transaction(() => {
      const bounds = dayBounds(date);
      const busy = bounds ? internalBusy(bounds.open, bounds.close) : [];
      if (!freeStarts(date, duration, owner.id, busy, block).includes(start)) throw new BookingError('slot_taken', 409);
      return insertBooking(owner.id, start, duration, 'confirmed', { block });
    })();
    syncCalendar();
    if (!block) {
      const by = owner.id === actor.id ? '' : ` (added by ${actor.name})`;
      notifier.admin(`📅 New booking\n${owner.name}${by}\n${when(booking)}`);
      notifier.user(owner, `✅ Your booking is confirmed: ${when(booking)}`);
    }
    return booking;
  }

  function canCancel(actor, booking) {
    if (!['pending', 'confirmed'].includes(booking.status) || booking.start_ts <= now()) return false;
    if (actor.role === 'admin') return true;
    if (booking.user_id !== actor.id) return false;
    // A request that is still waiting for approval can always be withdrawn.
    return booking.status === 'pending' || booking.start_ts - now() >= RULES.cancelNoticeHours * 60 * MINUTE;
  }

  function cancelBooking(actor, id) {
    const booking = getBooking(id);
    if (!booking || (actor.role !== 'admin' && booking.user_id !== actor.id)) throw new BookingError('not_found', 404);
    if (!canCancel(actor, booking)) throw new BookingError('too_late_to_cancel', 409);
    db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(id);
    closeSeriesIfEmpty(booking.series_id);
    syncCalendar();
    if (booking.blocked) return;
    const owner = getUser(booking.user_id);
    notifier.admin(`🗑️ Booking cancelled by ${actor.name}\n${owner.name}\n${when(booking)}`);
    notifier.user(owner, `🗑️ Booking cancelled: ${when(booking)}`);
  }

  function closeSeriesIfEmpty(seriesId) {
    if (!seriesId || getSeries(seriesId).status !== 'pending') return;
    if (!seriesBookings(seriesId).some(b => b.status === 'pending')) {
      db.prepare("UPDATE series SET status = 'cancelled' WHERE id = ?").run(seriesId);
    }
  }

  // --- Recurring bookings (need admin approval) ------------------------------------------------

  // A renter's request waits for approval; one made by an admin is approved as it is made.
  async function requestSeries(actor, request) {
    const { owner: user, block } = target(actor, request);
    const approved = actor.role === 'admin';
    const { date, time, duration } = parseRequest(request);
    const { intervalWeeks, occurrences } = request;
    if (![1, 2].includes(intervalWeeks) || !Number.isInteger(occurrences) ||
        occurrences < 2 || occurrences > RULES.maxOccurrences) {
      throw new BookingError('invalid_recurrence');
    }
    // Same wall-clock time every week, also across daylight saving changes.
    const dates = Array.from({ length: occurrences }, (_, i) => addDays(date, i * 7 * intervalWeeks));
    const starts = dates.map(d => zonedToUtc(d, time, timeZone));

    const series = db.transaction(() => {
      const taken = dates.filter((d, i) => {
        const start = starts[i];
        const end = start + duration * MINUTE;
        const bounds = dayBounds(d);
        if (!bounds || start < bounds.open || end > bounds.close) return true;
        const busy = internalBusy(start, end);
        // The first date must also be a start time the picker would offer.
        if (i === 0) {
          return !freeStarts(d, duration, user.id, internalBusy(bounds.open, bounds.close), block).includes(start);
        }
        return conflicts(start, end, user.id, busy, block);
      });
      if (taken.length) throw new BookingError('series_conflict', 409, taken);

      const id = randomUUID();
      db.prepare(`INSERT INTO series (id, user_id, start_date, start_time, duration, interval_weeks, occurrences,
        status, blocked, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(id, user.id, date, time, duration, intervalWeeks, occurrences,
          approved ? 'approved' : 'pending', block ? 1 : 0, now());
      // Pending occurrences hold their slots until the admin decides.
      const status = approved ? 'confirmed' : 'pending';
      for (const start of starts) insertBooking(user.id, start, duration, status, { seriesId: id, block });
      return getSeries(id);
    })();

    if (approved) {
      syncCalendar();
      if (!block && user.id !== actor.id) {
        notifier.user(user, `✅ A recurring booking was added for you: from ${date} at ${time}, ${occurrences} times`);
      }
      return series;
    }

    const every = intervalWeeks === 1 ? 'every week' : 'every 2 weeks';
    notifier.admin(
      `🔁 Recurring request\n${user.name}\nFrom ${date} at ${time}, ${duration} min, ${every}, ${occurrences} times`,
      [{ text: '✅ Approve', data: `series:approve:${series.id}` },
        { text: '❌ Reject', data: `series:reject:${series.id}` }]);
    return series;
  }

  function pendingSeries(id) {
    const series = getSeries(id);
    if (!series) throw new BookingError('not_found', 404);
    if (series.status !== 'pending') throw new BookingError('already_decided', 409, series.status);
    return series;
  }

  async function approveSeries(id) {
    pendingSeries(id);
    const upcoming = () => seriesBookings(id).filter(b => b.status === 'pending' && b.start_ts > now());
    if (!upcoming().length) throw new BookingError('series_expired', 409);

    db.transaction(() => {
      const taken = upcoming().filter(b => conflicts(b.start_ts, b.end_ts, b.user_id,
        internalBusy(b.start_ts, b.end_ts, id)));
      if (taken.length) throw new BookingError('series_conflict', 409, taken.map(b => local(b.start_ts).date));
      db.prepare("UPDATE bookings SET status = 'confirmed' WHERE series_id = ? AND status = 'pending' AND start_ts > ?")
        .run(id, now());
      db.prepare("UPDATE bookings SET status = 'rejected' WHERE series_id = ? AND status = 'pending'").run(id);
      db.prepare("UPDATE series SET status = 'approved' WHERE id = ?").run(id);
    })();

    syncCalendar();
    const series = getSeries(id);
    notifier.user(getUser(series.user_id),
      `✅ Your recurring booking was approved: from ${series.start_date} at ${series.start_time}`);
    return series;
  }

  function rejectSeries(id) {
    const series = pendingSeries(id);
    db.transaction(() => {
      db.prepare("UPDATE bookings SET status = 'rejected' WHERE series_id = ? AND status = 'pending'").run(id);
      db.prepare("UPDATE series SET status = 'rejected' WHERE id = ?").run(id);
    })();
    notifier.user(getUser(series.user_id),
      `❌ Your recurring booking request was declined: from ${series.start_date} at ${series.start_time}`);
    return getSeries(id);
  }

  // Cancels every occurrence the actor is still allowed to cancel; later-than-allowed ones stay booked.
  function cancelSeries(actor, id) {
    const series = getSeries(id);
    if (!series || (actor.role !== 'admin' && series.user_id !== actor.id)) throw new BookingError('not_found', 404);
    const all = seriesBookings(id);
    const cancellable = all.filter(b => canCancel(actor, b));
    if (!cancellable.length) throw new BookingError('too_late_to_cancel', 409);
    db.transaction(() => {
      const cancel = db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?");
      cancellable.forEach(b => cancel.run(b.id));
      db.prepare("UPDATE series SET status = 'cancelled' WHERE id = ?").run(id);
    })();
    syncCalendar();
    if (series.blocked) return { cancelled: cancellable.length };
    const owner = getUser(series.user_id);
    notifier.admin(`🗑️ Recurring booking cancelled by ${actor.name}\n${owner.name}\n` +
      `${cancellable.length} upcoming dates, from ${when(cancellable[0])}`);
    notifier.user(owner, `🗑️ Recurring booking cancelled (${cancellable.length} dates)`);
    return { cancelled: cancellable.length };
  }

  // --- Listings --------------------------------------------------------------------------------

  function listBookings(actor, { all = false } = {}) {
    const everyone = all && actor.role === 'admin' ? 1 : 0;
    return db.prepare(`SELECT b.*, u.name AS user_name FROM bookings b JOIN users u ON u.id = b.user_id
      WHERE b.status IN ('pending', 'confirmed') AND b.end_ts > ? AND (? = 1 OR b.user_id = ?)
      AND (? = 1 OR b.blocked = 0)
      ORDER BY b.start_ts`).all(now(), everyone, actor.id, everyone)
      .map(b => ({
        id: b.id,
        seriesId: b.series_id,
        userName: b.blocked ? null : b.user_name,
        blocked: Boolean(b.blocked),
        date: local(b.start_ts).date,
        start: local(b.start_ts).time,
        end: local(b.end_ts).time,
        status: b.status,
        canCancel: canCancel(actor, b)
      }));
  }

  const listPendingSeries = () => db.prepare(`SELECT s.*, u.name AS user_name FROM series s
    JOIN users u ON u.id = s.user_id WHERE s.status = 'pending' ORDER BY s.created_at`).all();

  return {
    availableSlots, daySchedule, book, cancelBooking, listBookings,
    requestSeries, approveSeries, rejectSeries, cancelSeries, listPendingSeries,
    getHours, setHours, syncCalendar
  };
}
