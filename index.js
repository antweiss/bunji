import { join, relative } from 'path';
import { fileURLToPath } from 'url';
import { createApp, ensureAdmins } from './app.js';
import { openDatabase } from './db.js';
import { createGoogle, loadCredentials } from './google.js';
import { createNotifier, telegramChannel } from './notify.js';
import { createScheduler } from './scheduling.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const env = process.env;
const port = env.PORT || 3000;

const config = {
  baseUrl: (env.BASE_URL || `http://localhost:${port}`).replace(/\/$/, ''),
  clinicName: env.CLINIC_NAME || 'Clinic',
  contactEmail: env.CONTACT_EMAIL,
  timeZone: env.CLINIC_TIMEZONE || 'Asia/Jerusalem',
  adminEmails: (env.ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean)
};

const databasePath = env.DATABASE_PATH || join(root, 'data', 'clinic.db');
// The Docker image always sets DATABASE_PATH, so check that a volume is really mounted there.
if (env.RAILWAY_ENVIRONMENT) {
  const mount = env.RAILWAY_VOLUME_MOUNT_PATH;
  if (!mount || relative(mount, databasePath).startsWith('..')) {
    throw new Error(`Attach a Railway volume that contains ${databasePath} (mount path /data), ` +
      'or users and bookings will be lost.');
  }
}

const db = openDatabase(databasePath);
ensureAdmins(db, config.adminEmails);

const googleAuth = createGoogle({
  db,
  credentials: loadCredentials(env, join(root, 'credentials.json')),
  baseUrl: config.baseUrl,
  calendarId: env.CALENDAR_ID
});

const telegram = env.TELEGRAM_BOT_TOKEN
  ? telegramChannel({ token: env.TELEGRAM_BOT_TOKEN, adminChatId: env.TELEGRAM_ADMIN_CHAT_ID })
  : null;
const notifier = createNotifier(telegram ? [telegram] : []);

const scheduler = createScheduler({ db, calendar: googleAuth.calendar, notifier, timeZone: config.timeZone });
telegram?.onDecision(scheduler);

// Retries any calendar write that failed earlier.
scheduler.syncCalendar();
setInterval(() => scheduler.syncCalendar(), 10 * 60 * 1000).unref();

createApp({ db, scheduler, googleAuth, notifier, config }).listen(port, '0.0.0.0', () => {
  console.log(`Listening on port ${port} - set the domain target port to ${port}`);
  console.log(`Clinic scheduler on ${config.baseUrl} (database: ${databasePath})`);
  if (!config.adminEmails.length) console.warn('ADMIN_EMAILS is not set: no one can become admin.');
  if (!googleAuth.configured) console.warn('Google credentials missing: no one can sign in.');
  if (!telegram) console.warn('TELEGRAM_BOT_TOKEN is not set: no Telegram notifications.');
});
