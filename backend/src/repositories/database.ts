import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

/**
 * Opens a file-backed SQLite database connection configured with WAL mode,
 * foreign key enforcement, and schema migrations.
 */
export function openDatabase(databasePath: string): Database.Database {
  if (databasePath !== ':memory:') {
    const dir = path.dirname(databasePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new Database(databasePath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  applyMigrations(db);
  return db;
}

function applyMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('user', 'admin')),
      created_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_nocase
      ON users (email COLLATE NOCASE);

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      event_code TEXT NOT NULL,
      name TEXT NOT NULL,
      venue TEXT NOT NULL,
      category TEXT NOT NULL,
      region TEXT NOT NULL DEFAULT 'outside_india' CHECK (region IN ('india', 'outside_india')),
      date_time TEXT NOT NULL,
      ticket_price_cents INTEGER NOT NULL CHECK (ticket_price_cents >= 0),
      seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
      total_seats INTEGER NOT NULL CHECK (total_seats >= 0),
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_events_code_nocase
      ON events (event_code COLLATE NOCASE);

    CREATE INDEX IF NOT EXISTS idx_events_datetime
      ON events (date_time);

    CREATE INDEX IF NOT EXISTS idx_events_category
      ON events (category);

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      booking_reference TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL,
      event_id TEXT NULL,
      event_code TEXT NOT NULL,
      event_name TEXT NOT NULL,
      event_venue TEXT NOT NULL,
      event_category TEXT NOT NULL,
      event_date_time TEXT NOT NULL,
      tickets INTEGER NOT NULL CHECK (tickets >= 1),
      unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
      total_price_cents INTEGER NOT NULL CHECK (total_price_cents >= 0),
      booked_at TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('confirmed', 'cancelled')),
      cancelled_at TEXT NULL,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
      FOREIGN KEY (event_id) REFERENCES events (id) ON DELETE SET NULL
    );

    CREATE INDEX IF NOT EXISTS idx_bookings_user_id
      ON bookings (user_id, booked_at DESC);

    CREATE INDEX IF NOT EXISTS idx_bookings_event_id
      ON bookings (event_id);
  `);

  const columns = db.prepare('PRAGMA table_info(events)').all() as Array<{ name: string }>;
  if (!columns.some((col) => col.name === 'region')) {
    db.exec(
      "ALTER TABLE events ADD COLUMN region TEXT NOT NULL DEFAULT 'outside_india' CHECK (region IN ('india', 'outside_india'));"
    );
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_events_region ON events (region);');
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_seeds (
      seed_key TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);
}
