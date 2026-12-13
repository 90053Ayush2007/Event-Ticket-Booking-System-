import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { openDatabase } from '../../src/repositories/database.js';
import { SqliteUserRepository } from '../../src/repositories/userRepository.js';
import { SqliteEventRepository } from '../../src/repositories/eventRepository.js';
import { SqliteBookingRepository } from '../../src/repositories/bookingRepository.js';
import { ConflictError } from '../../src/domain/errors.js';

describe('Repositories: SQLite Persistence & Atomic Transactions', () => {
  let tempDir: string;
  let dbPath: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eventhub-repo-'));
    dbPath = path.join(tempDir, 'test.db');
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('persists data across database connections with WAL and foreign keys enabled', () => {
    const db1 = openDatabase(dbPath);
    const journalMode = db1.pragma('journal_mode', { simple: true });
    const fkEnabled = db1.pragma('foreign_keys', { simple: true });
    expect(String(journalMode).toLowerCase()).toBe('wal');
    expect(fkEnabled).toBe(1);

    const userRepo1 = new SqliteUserRepository(db1);
    const created = userRepo1.create({
      name: 'Alice Tester',
      email: 'alice@example.com',
      passwordHash: 'hashed-secret',
      role: 'user'
    });
    db1.close();

    const db2 = openDatabase(dbPath);
    const userRepo2 = new SqliteUserRepository(db2);
    const reloaded = userRepo2.findByEmail('ALICE@example.com');
    expect(reloaded).not.toBeNull();
    expect(reloaded?.id).toBe(created.id);
    expect(reloaded?.name).toBe('Alice Tester');
    db2.close();
  });

  it('enforces case-insensitive unique event codes', () => {
    const db = openDatabase(dbPath);
    const eventRepo = new SqliteEventRepository(db);

    eventRepo.create({
      eventCode: 'EVT-900',
      name: 'Jazz Night',
      venue: 'Blue Hall',
      category: 'concert',
      region: 'outside_india',
      dateTime: '2026-12-28T20:00:00.000Z',
      ticketPriceCents: 4500,
      seatsAvailable: 100,
      description: 'Live quartet'
    });

    expect(() =>
      eventRepo.create({
        eventCode: 'evt-900',
        name: 'Duplicate Event',
        venue: 'Other Hall',
        category: 'concert',
        region: 'outside_india',
        dateTime: '2026-12-29T20:00:00.000Z',
        ticketPriceCents: 5000,
        seatsAvailable: 50,
        description: ''
      })
    ).toThrow(ConflictError);

    db.close();
  });

  it('atomically books and cancels tickets while preserving history if event is deleted', () => {
    const db = openDatabase(dbPath);
    const userRepo = new SqliteUserRepository(db);
    const eventRepo = new SqliteEventRepository(db);
    const bookingRepo = new SqliteBookingRepository(db);

    const user = userRepo.create({
      name: 'Bob',
      email: 'bob@example.com',
      passwordHash: 'hash',
      role: 'user'
    });

    const event = eventRepo.create({
      eventCode: 'CONF-2026',
      name: 'Tech Summit',
      venue: 'Expo Center',
      category: 'conference',
      region: 'outside_india',
      dateTime: '2026-12-29T09:00:00.000Z',
      ticketPriceCents: 12000,
      seatsAvailable: 10,
      description: 'Annual summit'
    });

    const nowIso = '2026-12-15T10:00:00.000Z';
    const booking = bookingRepo.bookTicketsAtomically({
      userId: user.id,
      eventId: event.id,
      tickets: 4,
      nowIso
    });

    expect(booking.tickets).toBe(4);
    expect(booking.totalPriceCents).toBe(48000);
    expect(booking.status).toBe('confirmed');

    const afterBook = eventRepo.findById(event.id);
    expect(afterBook?.seatsAvailable).toBe(6);

    const cancelled = bookingRepo.cancelBookingAtomically({
      bookingId: booking.id,
      userId: user.id,
      nowIso: '2026-12-16T10:00:00.000Z'
    });
    expect(cancelled.status).toBe('cancelled');

    const afterCancel = eventRepo.findById(event.id);
    expect(afterCancel?.seatsAvailable).toBe(10);

    // Deleting the event preserves historical booking snapshot via ON DELETE SET NULL
    expect(eventRepo.deleteById(event.id)).toBe(true);
    const myBookings = bookingRepo.findByUserId(user.id);
    expect(myBookings).toHaveLength(1);
    expect(myBookings[0]?.eventId).toBeNull();
    expect(myBookings[0]?.eventName).toBe('Tech Summit');

    db.close();
  });
});
