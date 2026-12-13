import crypto from 'node:crypto';
import type Database from 'better-sqlite3';
import { ConflictError } from '../domain/errors.js';
import type { ValidatedCreateEvent, ValidatedUpdateEvent } from '../domain/eventRules.js';
import type { EventRecord, EventRegion, EventSearchFilters } from '../domain/types.js';
import type { IEventRepository } from './interfaces.js';

interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  region: EventRegion;
  date_time: string;
  ticket_price_cents: number;
  seats_available: number;
  total_seats: number;
  description: string;
  created_at: string;
  updated_at: string;
}

function mapEventRow(row: EventRow): EventRecord {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    region: row.region ?? 'outside_india',
    dateTime: row.date_time,
    ticketPriceCents: row.ticket_price_cents,
    seatsAvailable: row.seats_available,
    totalSeats: row.total_seats,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function isUniqueCodeError(err: unknown): boolean {
  return err instanceof Error && err.message.includes('UNIQUE constraint failed');
}

export class SqliteEventRepository implements IEventRepository {
  constructor(private readonly db: Database.Database) {}

  create(params: ValidatedCreateEvent): EventRecord {
    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();

    try {
      this.db
        .prepare(
          `INSERT INTO events (
            id, event_code, name, venue, category, region, date_time,
            ticket_price_cents, seats_available, total_seats, description,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          params.eventCode,
          params.name,
          params.venue,
          params.category,
          params.region,
          params.dateTime,
          params.ticketPriceCents,
          params.seatsAvailable,
          params.seatsAvailable,
          params.description,
          nowIso,
          nowIso
        );
    } catch (err: unknown) {
      if (isUniqueCodeError(err)) {
        throw new ConflictError(`Event code '${params.eventCode}' already exists`);
      }
      throw err;
    }

    return this.findById(id)!;
  }

  findById(id: string): EventRecord | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ? LIMIT 1')
      .get(id) as EventRow | undefined;
    return row ? mapEventRow(row) : null;
  }

  findByCode(eventCode: string): EventRecord | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE event_code = ? COLLATE NOCASE LIMIT 1')
      .get(eventCode.trim()) as EventRow | undefined;
    return row ? mapEventRow(row) : null;
  }

  listUpcoming(nowIso: string): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
      .all(nowIso) as EventRow[];
    return rows.map(mapEventRow);
  }

  listAll(): EventRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM events ORDER BY date_time ASC')
      .all() as EventRow[];
    return rows.map(mapEventRow);
  }

  search(filters: EventSearchFilters, nowIso: string): EventRecord[] {
    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (!filters.includePast) {
      clauses.push('date_time > ?');
      params.push(nowIso);
    }

    if (filters.query) {
      const pattern = `%${filters.query.trim().toLowerCase()}%`;
      clauses.push(
        '(LOWER(name) LIKE ? OR LOWER(venue) LIKE ? OR LOWER(event_code) LIKE ? OR LOWER(description) LIKE ?)'
      );
      params.push(pattern, pattern, pattern, pattern);
    }

    if (filters.name) {
      clauses.push('LOWER(name) LIKE ?');
      params.push(`%${filters.name.trim().toLowerCase()}%`);
    }

    if (filters.venue) {
      clauses.push('LOWER(venue) LIKE ?');
      params.push(`%${filters.venue.trim().toLowerCase()}%`);
    }

    if (filters.category) {
      const categories = filters.category
        .split(',')
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean);
      if (categories.length === 1) {
        clauses.push('LOWER(category) = ?');
        params.push(categories[0]!);
      } else if (categories.length > 1) {
        const placeholders = categories.map(() => '?').join(', ');
        clauses.push(`LOWER(category) IN (${placeholders})`);
        params.push(...categories);
      }
    }

    if (filters.region) {
      clauses.push('region = ?');
      params.push(filters.region);
    }

    if (filters.startDate) {
      clauses.push('date_time >= ?');
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      clauses.push('date_time <= ?');
      params.push(filters.endDate);
    }

    if (filters.minPriceCents !== undefined) {
      clauses.push('ticket_price_cents >= ?');
      params.push(filters.minPriceCents);
    }

    if (filters.maxPriceCents !== undefined) {
      clauses.push('ticket_price_cents <= ?');
      params.push(filters.maxPriceCents);
    }

    if (filters.availableOnly) {
      clauses.push('seats_available > 0');
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const orderSql = this.resolveOrderSql(filters.sort);

    const rows = this.db
      .prepare(`SELECT * FROM events ${whereSql} ${orderSql}`)
      .all(...params) as EventRow[];

    return rows.map(mapEventRow);
  }

  private resolveOrderSql(sort?: EventSearchFilters['sort']): string {
    switch (sort) {
      case 'date_desc':
        return 'ORDER BY date_time DESC';
      case 'price_asc':
        return 'ORDER BY ticket_price_cents ASC, date_time ASC';
      case 'price_desc':
        return 'ORDER BY ticket_price_cents DESC, date_time ASC';
      case 'seats_desc':
        return 'ORDER BY seats_available DESC, date_time ASC';
      case 'date_asc':
      default:
        return 'ORDER BY date_time ASC';
    }
  }

  update(id: string, updates: ValidatedUpdateEvent): EventRecord | null {
    const existing = this.findById(id);
    if (!existing) {
      return null;
    }

    const nextCode = updates.eventCode ?? existing.eventCode;
    const nextName = updates.name ?? existing.name;
    const nextVenue = updates.venue ?? existing.venue;
    const nextCategory = updates.category ?? existing.category;
    const nextRegion = updates.region ?? existing.region;
    const nextDateTime = updates.dateTime ?? existing.dateTime;
    const nextPriceCents = updates.ticketPriceCents ?? existing.ticketPriceCents;
    const nextSeats = updates.seatsAvailable ?? existing.seatsAvailable;
    const nextDescription = updates.description ?? existing.description;

    const bookedSeats = Math.max(0, existing.totalSeats - existing.seatsAvailable);
    const nextTotalSeats =
      updates.seatsAvailable !== undefined
        ? bookedSeats + nextSeats
        : existing.totalSeats;

    const updatedAt = new Date().toISOString();

    try {
      this.db
        .prepare(
          `UPDATE events
           SET event_code = ?, name = ?, venue = ?, category = ?, region = ?, date_time = ?,
               ticket_price_cents = ?, seats_available = ?, total_seats = ?,
               description = ?, updated_at = ?
           WHERE id = ?`
        )
        .run(
          nextCode,
          nextName,
          nextVenue,
          nextCategory,
          nextRegion,
          nextDateTime,
          nextPriceCents,
          nextSeats,
          nextTotalSeats,
          nextDescription,
          updatedAt,
          id
        );
    } catch (err: unknown) {
      if (isUniqueCodeError(err)) {
        throw new ConflictError(`Event code '${nextCode}' already exists`);
      }
      throw err;
    }

    return this.findById(id);
  }

  addSeats(id: string, seatsToAdd: number): EventRecord | null {
    const updatedAt = new Date().toISOString();
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + ?,
             total_seats = total_seats + ?,
             updated_at = ?
         WHERE id = ?`
      )
      .run(seatsToAdd, seatsToAdd, updatedAt, id);

    if (result.changes === 0) {
      return null;
    }
    return this.findById(id);
  }

  deleteById(id: string): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }

  countEvents(): number {
    const row = this.db.prepare('SELECT COUNT(*) as total FROM events').get() as { total: number };
    return row.total;
  }
}
