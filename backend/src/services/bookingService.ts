import { validateTicketCount } from '../domain/bookingRules.js';
import type { Clock } from '../domain/clock.js';
import { fromCents } from '../domain/eventRules.js';
import type { BookingRecord, PublicBooking, PublicEvent } from '../domain/types.js';
import type { IBookingRepository, IEventRepository } from '../repositories/interfaces.js';
import { toPublicEvent } from './eventService.js';

export function toPublicBooking(record: BookingRecord, now: Date): PublicBooking {
  const eventTimestamp = new Date(record.eventDateTime).getTime();
  const canCancel =
    record.status === 'confirmed' && !Number.isNaN(eventTimestamp) && eventTimestamp > now.getTime();

  return {
    id: record.id,
    bookingReference: record.bookingReference,
    userId: record.userId,
    eventId: record.eventId,
    eventCode: record.eventCode,
    eventName: record.eventName,
    eventVenue: record.eventVenue,
    eventCategory: record.eventCategory,
    eventDateTime: record.eventDateTime,
    tickets: record.tickets,
    unitPrice: fromCents(record.unitPriceCents),
    totalPrice: fromCents(record.totalPriceCents),
    bookedAt: record.bookedAt,
    status: record.status,
    cancelledAt: record.cancelledAt,
    canCancel
  };
}

export interface BookTicketsResult {
  booking: PublicBooking;
  event: PublicEvent;
}

export interface CancelBookingResult {
  booking: PublicBooking;
  event: PublicEvent | null;
}

export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly eventRepository: IEventRepository,
    private readonly clock: Clock
  ) {}

  bookTickets(
    userId: string,
    eventId: string,
    rawPayload: Record<string, unknown>
  ): BookTicketsResult {
    const tickets = validateTicketCount(rawPayload.tickets);
    const now = this.clock.now();

    const record = this.bookingRepository.bookTicketsAtomically({
      userId,
      eventId,
      tickets,
      nowIso: now.toISOString()
    });

    const updatedEvent = this.eventRepository.findById(eventId)!;

    return {
      booking: toPublicBooking(record, now),
      event: toPublicEvent(updatedEvent)
    };
  }

  getUserBookings(userId: string): PublicBooking[] {
    const now = this.clock.now();
    return this.bookingRepository
      .findByUserId(userId)
      .map((record) => toPublicBooking(record, now));
  }

  cancelBooking(userId: string, bookingId: string): CancelBookingResult {
    const now = this.clock.now();
    const cancelled = this.bookingRepository.cancelBookingAtomically({
      bookingId,
      userId,
      nowIso: now.toISOString()
    });

    const updatedEvent = cancelled.eventId
      ? this.eventRepository.findById(cancelled.eventId)
      : null;

    return {
      booking: toPublicBooking(cancelled, now),
      event: updatedEvent ? toPublicEvent(updatedEvent) : null
    };
  }
}
