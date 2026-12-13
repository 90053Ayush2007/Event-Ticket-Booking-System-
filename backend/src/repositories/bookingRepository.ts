import crypto from 'node:crypto';
import type Database from 'better-sqlite3';
import { assertBookableEvent, assertCanCancelBooking, calculateBookingTotalCents } from '../domain/bookingRules.js';
import { ConflictError, NotFoundError } from '../domain/errors.js';
import type { BookingRecord, BookingStatus } from '../domain/types.js';
import type {
  BookTicketsParams,
  CancelBookingParams,
  IBookingRepository
} from './interfaces.js';

interface BookingRow {
  id: string;
  booking_reference: string;
  user_id: string;
  event_id: string | null;
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_date_time: string;
  tickets: number;
  unit_price_cents: number;
  total_price_cents: number;
  booked_at: string;
  status: BookingStatus;
  cancelled_at: string | null;
}

interface EventTxRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price_cents: number;
  seats_available: number;
}

function mapBookingRow(row: BookingRow): BookingRecord {
  return {
    id: row.id,
    bookingReference: row.booking_reference,
    userId: row.user_id,
    eventId: row.event_id,
    eventCode: row.event_code,
    eventName: row.event_name,
    eventVenue: row.event_venue,
    eventCategory: row.event_category,
    eventDateTime: row.event_date_time,
    tickets: row.tickets,
    unitPriceCents: row.unit_price_cents,
    totalPriceCents: row.total_price_cents,
    bookedAt: row.booked_at,
    status: row.status,
    cancelledAt: row.cancelled_at
  };
}

function generateBookingReference(): string {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `BK-${token}`;
}

export class SqliteBookingRepository implements IBookingRepository {
  constructor(private readonly db: Database.Database) {}

  bookTicketsAtomically(params: BookTicketsParams): BookingRecord {
    const runTx = this.db.transaction((input: BookTicketsParams): BookingRecord => {
      const event = this.db
        .prepare('SELECT * FROM events WHERE id = ? LIMIT 1')
        .get(input.eventId) as EventTxRow | undefined;

      if (!event) {
        throw new NotFoundError('Event not found');
      }

      assertBookableEvent(
        { dateTime: event.date_time, seatsAvailable: event.seats_available },
        input.tickets,
        new Date(input.nowIso)
      );

      // Atomic guarded decrement ensures seats never go negative under concurrent load
      const decrementResult = this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available - ?, updated_at = ?
           WHERE id = ? AND seats_available >= ? AND date_time > ?`
        )
        .run(input.tickets, input.nowIso, input.eventId, input.tickets, input.nowIso);

      if (decrementResult.changes !== 1) {
        throw new ConflictError('Insufficient seats available to complete booking');
      }

      const bookingId = crypto.randomUUID();
      const bookingReference = generateBookingReference();
      const totalPriceCents = calculateBookingTotalCents(event.ticket_price_cents, input.tickets);

      this.db
        .prepare(
          `INSERT INTO bookings (
            id, booking_reference, user_id, event_id,
            event_code, event_name, event_venue, event_category, event_date_time,
            tickets, unit_price_cents, total_price_cents,
            booked_at, status, cancelled_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', NULL)`
        )
        .run(
          bookingId,
          bookingReference,
          input.userId,
          event.id,
          event.event_code,
          event.name,
          event.venue,
          event.category,
          event.date_time,
          input.tickets,
          event.ticket_price_cents,
          totalPriceCents,
          input.nowIso
        );

      return this.findById(bookingId)!;
    });

    return runTx.immediate(params);
  }

  cancelBookingAtomically(params: CancelBookingParams): BookingRecord {
    const runTx = this.db.transaction((input: CancelBookingParams): BookingRecord => {
      const booking = this.findById(input.bookingId);
      if (!booking) {
        throw new NotFoundError('Booking not found');
      }

      // If the event still exists, check its live start time; otherwise use snapshotted dateTime
      const liveEvent = booking.eventId
        ? (this.db
            .prepare('SELECT date_time FROM events WHERE id = ? LIMIT 1')
            .get(booking.eventId) as { date_time: string } | undefined)
        : undefined;

      const eventDateTime = liveEvent ? liveEvent.date_time : booking.eventDateTime;

      assertCanCancelBooking(
        {
          id: booking.id,
          userId: booking.userId,
          status: booking.status,
          eventDateTime
        },
        input.userId,
        new Date(input.nowIso)
      );

      const updateResult = this.db
        .prepare(
          `UPDATE bookings
           SET status = 'cancelled', cancelled_at = ?
           WHERE id = ? AND status = 'confirmed'`
        )
        .run(input.nowIso, input.bookingId);

      if (updateResult.changes !== 1) {
        throw new ConflictError('Booking has already been cancelled');
      }

      if (booking.eventId) {
        this.db
          .prepare(
            `UPDATE events
             SET seats_available = seats_available + ?, updated_at = ?
             WHERE id = ?`
          )
          .run(booking.tickets, input.nowIso, booking.eventId);
      }

      return this.findById(input.bookingId)!;
    });

    return runTx.immediate(params);
  }

  findById(id: string): BookingRecord | null {
    const row = this.db
      .prepare('SELECT * FROM bookings WHERE id = ? LIMIT 1')
      .get(id) as BookingRow | undefined;
    return row ? mapBookingRow(row) : null;
  }

  findByUserId(userId: string): BookingRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM bookings WHERE user_id = ? ORDER BY booked_at DESC, rowid DESC')
      .all(userId) as BookingRow[];
    return rows.map(mapBookingRow);
  }

  countConfirmedBookings(): number {
    const row = this.db
      .prepare("SELECT COUNT(*) as total FROM bookings WHERE status = 'confirmed'")
      .get() as { total: number };
    return row.total;
  }
}
