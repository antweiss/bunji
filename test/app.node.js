import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, createSession, ensureAdmins } from '../app.js';
import { openDatabase } from '../db.js';
import { createNotifier } from '../notify.js';
import { createScheduler } from '../scheduling.js';

test('permissions over HTTP', async t => {
  const db = openDatabase(':memory:');
  ensureAdmins(db, ['boss@example.com']);
  const calendar = { isConnected: () => false, account: () => null };
  const notifier = createNotifier();
  const scheduler = createScheduler({ db, calendar, notifier, timeZone: 'Asia/Jerusalem' });
  let email = 'stranger@example.com';
  const googleAuth = {
    configured: true,
    calendar,
    authUrl: state => `https://google.invalid/?state=${state}`,
    exchange: async () => ({ email })
  };
  const config = { baseUrl: 'http://localhost', adminEmails: ['boss@example.com'], timeZone: 'Asia/Jerusalem' };
  const server = createApp({ db, scheduler, googleAuth, notifier, config }).listen(0);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (path, cookie, method = 'GET', body) => fetch(base + path, {
    method, redirect: 'manual',
    headers: { cookie: cookie || '', ...(body && { 'content-type': 'application/json' }) },
    body: body && JSON.stringify(body)
  });
  const signIn = async () => {
    const start = await call('/auth/google');
    const state = new URL(start.headers.get('location')).searchParams.get('state');
    return call(`/auth/google/callback?code=x&state=${state}`, `oauth_state=${state}`);
  };

  for (const path of ['/', '/privacy', '/terms']) {
    const page = await call(path);
    assert.equal(page.status, 200);
    assert.ok(!(await page.text()).includes('{{'));
  }
  for (const path of ['/logo.svg', '/icon-180.png']) assert.equal((await call(path)).status, 200);
  assert.equal((await call('/api/bookings')).status, 401);
  assert.equal((await call('/memory')).status, 401);
  assert.equal((await signIn()).headers.get('location'), '/?error=not_registered');
  const forged = await call('/auth/google/callback?code=x&state=login.forged', 'oauth_state=login.other');
  assert.equal(forged.headers.get('location'), '/?error=login_failed');

  const boss = db.prepare('SELECT id FROM users').get();
  const admin = `session=${createSession(db, boss.id)}`;
  const created = await call('/api/admin/users', admin, 'POST', { email: 'Dana@Example.com', name: 'Dana' });
  const dana = await created.json();
  assert.equal(dana.email, 'dana@example.com');

  email = 'dana@example.com';
  const session = (await signIn()).headers.getSetCookie().find(c => c.startsWith('session=')).split(';')[0];
  assert.equal((await call('/api/me', session)).status, 200);
  assert.equal((await call('/api/admin/users', session)).status, 403);
  assert.equal((await call('/api/bookings', session, 'POST')).status, 415); // no cross-site form posts

  await call(`/api/admin/users/${dana.id}`, admin, 'PUT', { active: false });
  assert.equal((await call('/api/me', session)).status, 401);
  const demote = await call(`/api/admin/users/${boss.id}`, admin, 'PUT', { role: 'renter' });
  assert.equal(demote.status, 409);
});
