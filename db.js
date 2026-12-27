import Database from 'better-sqlite3';
import { mkdirSync } from 'fs';
import { dirname } from 'path';

// Sunday first. Editable by the admin in the app.
export const DEFAULT_HOURS = [
  ...Array(5).fill({ start: '08:00', end: '21:00' }),
  { start: '08:00', end: '14:00' },
  null
];

export function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      phone TEXT,
      telegram_chat_id TEXT,
      role TEXT NOT NULL DEFAULT 'renter' CHECK (role IN ('admin', 'renter')),
      active INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS series (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      start_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      duration INTEGER NOT NULL,
      interval_weeks INTEGER NOT NULL,
      occurrences INTEGER NOT NULL,
      blocked INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      series_id TEXT REFERENCES series(id),
      start_ts INTEGER NOT NULL,
      end_ts INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'cancelled', 'rejected')),
      calendar_event_id TEXT,
      blocked INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_bookings_time ON bookings(start_ts, end_ts);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);
  // Columns added after the first release.
  for (const table of ['series', 'bookings']) {
    if (!db.pragma(`table_info(${table})`).some(column => column.name === 'blocked')) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN blocked INTEGER NOT NULL DEFAULT 0`);
    }
  }
  return db;
}

export function settingsStore(db) {
  return {
    get(key, fallback = null) {
      const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
      return row ? JSON.parse(row.value) : fallback;
    },
    set(key, value) {
      db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
        .run(key, JSON.stringify(value));
    },
    delete(key) {
      db.prepare('DELETE FROM settings WHERE key = ?').run(key);
    }
  };
}
