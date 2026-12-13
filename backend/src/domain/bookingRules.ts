import { ConflictError, ForbiddenError, ValidationError } from './errors.js';
import type { BookingStatus } from './types.js';

export interface BookableEventSnapshot {
  dateTime: string;
  seatsAvailable: number;
}

export interface CancellableBookingSnapshot {
  id: string;
  userId: string;
  status: BookingStatus;
  eventDateTime: string;
}

/**
 * Validates that the requested ticket count is a whole integer of at least 1.
 */
export function validateTicketCount(tickets: unknown): number {
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw new ValidationError('tickets must be a whole number of at least 1');
  }
  return tickets;
}

/**
 * Enforces business invariants prior to booking: event must be upcoming and have sufficient seats.
 */
export function assertBookableEvent(
  event: BookableEventSnapshot,
  tickets: number,
  now: Date
): void {
  const eventTimestamp = new Date(event.dateTime).getTime();
  if (Number.isNaN(eventTimestamp) || eventTimestamp <= now.getTime()) {
    throw new ValidationError('Cannot book tickets for an event that has already started or passed');
  }

  if (event.seatsAvailable === 0) {
    throw new ConflictError('Event is sold out');
  }

  if (tickets > event.seatsAvailable) {
    throw new ConflictError(
      `Only ${event.seatsAvailable} seat${event.seatsAvailable === 1 ? '' : 's'} available`
    );
  }
}

/**
 * Computes exact booking total in integer cents from unit price at booking time.
 */
export function calculateBookingTotalCents(unitPriceCents: number, tickets: number): number {
  return unitPriceCents * tickets;
}

/**
 * Enforces cancellation business rules: ownership, single-cancel idempotency, and future event start.
 */
export function assertCanCancelBooking(
  booking: CancellableBookingSnapshot,
  requesterUserId: string,
  now: Date
): void {
  if (booking.userId !== requesterUserId) {
    throw new ForbiddenError('Only the user who made this booking can cancel it');
  }

  if (booking.status === 'cancelled') {
    throw new ConflictError('Booking has already been cancelled');
  }

  const eventTimestamp = new Date(booking.eventDateTime).getTime();
  if (Number.isNaN(eventTimestamp) || eventTimestamp <= now.getTime()) {
    throw new ValidationError('Cannot cancel a booking after the event has started');
  }
}
