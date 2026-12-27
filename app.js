// HTTP routes, sessions and permissions.
import http from 'http';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { BookingError, RULES } from './scheduling.js';
import { utcToZoned } from './time.js';
import { getCPU, getMem } from './info.js';

const PUBLIC = join(fileURLToPath(new URL('.', import.meta.url)), 'public');
const ASSETS = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/logo.svg': ['logo.svg', 'image/svg+xml'],
  '/icon-180.png': ['icon-180.png', 'image/png']
};
// Public legal pages, linked from the Google consent screen.
const LEGAL = { '/privacy': 'privacy.html', '/terms': 'terms.html' };
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const SESSION_DAYS = 14;
const hash = value => createHash('sha256').update(value).digest('hex');

export function createSession(db, userId, now = Date.now()) {
  const token = randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .run(hash(token), userId, now + SESSION_DAYS * 24 * 60 * 60 * 1000);
  return token;
}

export function ensureAdmins(db, emails) {
  for (const email of emails) {
    db.prepare(`INSERT INTO users (id, email, name, role, created_at) VALUES (?, ?, ?, 'admin', ?)
      ON CONFLICT(email) DO UPDATE SET role = 'admin', active = 1`)
      .run(randomUUID(), email, email.split('@')[0], Date.now());
  }
}

const cookies = req => Object.fromEntries((req.headers.cookie || '').split(';')
  .map(c => c.trim().split('=')).filter(c => c.length === 2));

async function readJson(req) {
  if (!req.headers['content-type']?.startsWith('application/json')) throw new BookingError('json_required', 415);
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 10_000) throw new BookingError('too_large', 413);
  }
  try {
    const value = JSON.parse(body || '{}');
    if (value && typeof value === 'object') return value;
  } catch { /* handled below */ }
  throw new BookingError('invalid_json');
}

export function createApp({ db, scheduler, googleAuth, notifier, config }) {
  const secure = config.baseUrl.startsWith('https:') ? '; Secure' : '';
  const cookie = (name, value, maxAge) => `${name}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
  const userByEmail = db.prepare('SELECT * FROM users WHERE email = ?');
  const publicUser = u => ({
    id: u.id, email: u.email, name: u.name, phone: u.phone,
    telegramChatId: u.telegram_chat_id, role: u.role, active: Boolean(u.active)
  });

  function currentUser(req) {
    const { session } = cookies(req);
    if (!session) return null;
    return db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`).get(hash(session), Date.now()) || null;
  }

  // Users are created by the admin only; there is no self sign-up.
  function saveUser(body, existing) {
    const text = (key, column) => body[key] === undefined ? existing?.[column] ?? null : String(body[key]).trim() || null;
    const user = {
      id: existing?.id || randomUUID(),
      email: existing ? existing.email : String(body.email || '').trim().toLowerCase(),
      name: text('name', 'name'),
      phone: text('phone', 'phone'),
      telegram: text('telegramChatId', 'telegram_chat_id'),
      role: body.role ?? existing?.role ?? 'renter',
      active: (body.active ?? existing?.active ?? true) ? 1 : 0
    };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email) || !user.name || !['admin', 'renter'].includes(user.role)) {
      throw new BookingError('invalid_user');
    }
    if (config.adminEmails.includes(user.email) && (user.role !== 'admin' || !user.active)) {
      throw new BookingError('protected_admin', 409);
    }
    if (!existing && userByEmail.get(user.email)) throw new BookingError('user_exists', 409);
    db.prepare(`INSERT INTO users (id, email, name, phone, telegram_chat_id, role, active, created_at)
      VALUES (@id, @email, @name, @phone, @telegram, @role, @active, @now)
      ON CONFLICT(id) DO UPDATE SET name = @name, phone = @phone, telegram_chat_id = @telegram,
        role = @role, active = @active`).run({ ...user, now: Date.now() });
    if (!user.active) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
    return publicUser(userByEmail.get(user.email));
  }

  // [method, path pattern, access, handler]
  const routes = [
    ['GET', /^\/api\/me$/, 'user', ({ user }) => ({
      user: publicUser(user),
      clinicName: config.clinicName,
      today: utcToZoned(Date.now(), config.timeZone).date,
      timeZone: config.timeZone,
      rules: RULES
    })],
    ['GET', /^\/api\/slots$/, 'user', async ({ user, url }) => ({
      slots: await scheduler.availableSlots(user, url.searchParams.get('date'), Number(url.searchParams.get('duration')),
        { userId: url.searchParams.get('for'), block: url.searchParams.get('block') === '1' })
    })],
    ['GET', /^\/api\/schedule$/, 'user', async ({ user, url }) => ({
      busy: await scheduler.daySchedule(user, url.searchParams.get('date'))
    })],
    ['GET', /^\/api\/bookings$/, 'user', ({ user, url }) =>
      scheduler.listBookings(user, { all: url.searchParams.get('all') === '1' })],
    ['POST', /^\/api\/bookings$/, 'user', async ({ user, body }) => {
      const booking = await scheduler.book(user, body);
      return { id: booking.id };
    }],
    ['POST', /^\/api\/bookings\/([\w-]+)\/cancel$/, 'user', ({ user, params }) => {
      scheduler.cancelBooking(user, params[0]);
      return { ok: true };
    }],
    ['POST', /^\/api\/series$/, 'user', async ({ user, body }) => {
      const series = await scheduler.requestSeries(user, body);
      return { id: series.id };
    }],
    ['POST', /^\/api\/series\/([\w-]+)\/cancel$/, 'user', ({ user, params }) => scheduler.cancelSeries(user, params[0])],
    ['POST', /^\/api\/series\/([\w-]+)\/approve$/, 'admin', async ({ params }) => {
      await scheduler.approveSeries(params[0]);
      return { ok: true };
    }],
    ['POST', /^\/api\/series\/([\w-]+)\/reject$/, 'admin', ({ params }) => {
      scheduler.rejectSeries(params[0]);
      return { ok: true };
    }],

    ['GET', /^\/api\/admin\/series$/, 'admin', () => scheduler.listPendingSeries()],
    ['GET', /^\/api\/admin\/users$/, 'admin', () =>
      db.prepare('SELECT * FROM users ORDER BY active DESC, name').all().map(publicUser)],
    ['POST', /^\/api\/admin\/users$/, 'admin', ({ body }) => saveUser(body)],
    ['PUT', /^\/api\/admin\/users\/([\w-]+)$/, 'admin', ({ body, params }) => {
      const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(params[0]);
      if (!existing) throw new BookingError('not_found', 404);
      return saveUser(body, existing);
    }],
    ['GET', /^\/api\/admin\/hours$/, 'admin', () => scheduler.getHours()],
    ['PUT', /^\/api\/admin\/hours$/, 'admin', ({ body }) => {
      scheduler.setHours(body.hours);
      return { ok: true };
    }],
    ['GET', /^\/api\/admin\/status$/, 'admin', () => ({
      calendarConnected: googleAuth.calendar.isConnected(),
      calendarAccount: googleAuth.calendar.account(),
      channels: notifier.channels
    })],
    ['POST', /^\/api\/admin\/calendar\/disconnect$/, 'admin', () => {
      googleAuth.calendar.disconnect();
      return { ok: true };
    }],
    ['GET', /^\/memory$/, 'admin', () => getMem()],
    ['GET', /^\/cpu$/, 'admin', () => getCPU()]
  ];

  const redirect = (res, location, setCookies = []) => {
    res.writeHead(302, { Location: location, 'Set-Cookie': setCookies });
    res.end();
  };

  function startOAuth(res, purpose) {
    if (!googleAuth.configured) return redirect(res, '/?error=google_not_configured');
    const state = `${purpose}.${randomBytes(16).toString('base64url')}`;
    redirect(res, googleAuth.authUrl(state, purpose), [cookie('oauth_state', state, 600)]);
  }

  async function finishOAuth(req, res, url) {
    const state = url.searchParams.get('state');
    const code = url.searchParams.get('code');
    const clearState = cookie('oauth_state', '', 0);
    if (!code || !state || state !== cookies(req).oauth_state) {
      return redirect(res, '/?error=login_failed', [clearState]);
    }
    const identity = await googleAuth.exchange(code);

    if (state.startsWith('calendar.')) {
      if (currentUser(req)?.role !== 'admin') return redirect(res, '/?error=login_failed', [clearState]);
      if (!identity.refreshToken || !identity.hasCalendarScope) {
        return redirect(res, '/?error=calendar_permission#admin', [clearState]);
      }
      googleAuth.calendar.connect(identity.refreshToken, identity.email);
      scheduler.syncCalendar();
      return redirect(res, '/#admin', [clearState]);
    }

    const user = identity.email && userByEmail.get(identity.email);
    if (!user || !user.active) return redirect(res, '/?error=not_registered', [clearState]);
    redirect(res, '/', [clearState, cookie('session', createSession(db, user.id), SESSION_DAYS * 86400)]);
  }

  async function handle(req, res) {
    const url = new URL(req.url, config.baseUrl);
    const json = (status, data, headers = {}) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
      res.end(JSON.stringify(data));
    };

    if (req.method === 'GET' && Object.hasOwn(ASSETS, url.pathname)) {
      const [file, type] = ASSETS[url.pathname];
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'",
        'X-Content-Type-Options': 'nosniff'
      });
      // The home page carries the app name, which must match the one on the Google consent screen.
      return res.end(file === 'index.html'
        ? readFileSync(join(PUBLIC, file), 'utf8').replaceAll('{{name}}', escapeHtml(config.clinicName || 'Clinic'))
        : readFileSync(join(PUBLIC, file)));
    }
    if (req.method === 'GET' && Object.hasOwn(LEGAL, url.pathname)) {
      const email = config.contactEmail && escapeHtml(config.contactEmail);
      const link = email && `<a href="mailto:${email}">${email}</a>`;
      const values = {
        name: escapeHtml(config.clinicName || 'Clinic'),
        contactHe: link || 'פנו למנהל הקליניקה.',
        contactEn: link || 'Contact the clinic manager.',
        contactRu: link || 'Обратитесь к управляющему клиникой.'
      };
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
      return res.end(readFileSync(join(PUBLIC, LEGAL[url.pathname]), 'utf8')
        .replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]));
    }
    if (req.method === 'GET' && url.pathname === '/auth/google') return startOAuth(res, 'login');
    if (req.method === 'GET' && url.pathname === '/auth/google/calendar') {
      if (currentUser(req)?.role !== 'admin') return redirect(res, '/');
      return startOAuth(res, 'calendar');
    }
    if (req.method === 'GET' && url.pathname === '/auth/google/callback') return finishOAuth(req, res, url);
    if (req.method === 'POST' && url.pathname === '/api/logout') {
      const { session } = cookies(req);
      if (session) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash(session));
      return json(200, { ok: true }, { 'Set-Cookie': cookie('session', '', 0) });
    }

    for (const [method, pattern, access, handler] of routes) {
      const match = req.method === method && url.pathname.match(pattern);
      if (!match) continue;
      const user = currentUser(req);
      if (!user) return json(401, { error: 'login_required' });
      if (access === 'admin' && user.role !== 'admin') return json(403, { error: 'forbidden' });
      const body = method === 'GET' ? {} : await readJson(req);
      return json(200, await handler({ user, url, body, params: match.slice(1) }));
    }
    json(404, { error: 'not_found' });
  }

  return http.createServer((req, res) => {
    handle(req, res).catch(error => {
      const known = error instanceof BookingError;
      if (!known) console.error(`${req.method} ${req.url.split('?')[0]} failed:`, error);
      if (res.headersSent) return res.end();
      res.writeHead(known ? error.status : 500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(known ? { error: error.code, details: error.details } : { error: 'server_error' }));
    });
  });
}
