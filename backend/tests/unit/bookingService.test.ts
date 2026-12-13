import { describe, it, expect, vi } from 'vitest';
import { BookingService } from '../../src/services/bookingService.js';
import { ValidationError } from '../../src/domain/errors.js';
import type { Clock } from '../../src/domain/clock.js';
import type { IBookingRepository, IEventRepository } from '../../src/repositories/interfaces.js';
import type { BookingRecord, EventRecord } from '../../src/domain/types.js';

describe('Unit: BookingService', () => {
  const fixedNow = new Date('2026-12-15T12:00:00.000Z');
  const clock: Clock = { now: () => fixedNow };

  const sampleEvent: EventRecord = {
    id: 'evt-1',
    eventCode: 'EVT-1',
    name: 'Tech Gala',
    venue: 'Hall A',
    category: 'conference',
    region: 'outside_india',
    dateTime: '2026-12-25T18:00:00.000Z',
    ticketPriceCents: 4999,
    seatsAvailable: 10,
    totalSeats: 10,
    description: '',
    createdAt: '2026-12-13T10:00:00.000Z',
    updatedAt: '2026-12-13T10:00:00.000Z'
  };

  const sampleBooking: BookingRecord = {
    id: 'bk-1',
    bookingReference: 'BK-ABCDEF',
    userId: 'user-1',
    eventId: 'evt-1',
    eventCode: 'EVT-1',
    eventName: 'Tech Gala',
    eventVenue: 'Hall A',
    eventCategory: 'conference',
    eventDateTime: '2026-12-25T18:00:00.000Z',
    tickets: 2,
    unitPriceCents: 4999,
    totalPriceCents: 9998,
    bookedAt: '2026-12-15T12:00:00.000Z',
    status: 'confirmed',
    cancelledAt: null
  };

  it('rejects invalid ticket counts before hitting repository', () => {
    const bookingRepo: IBookingRepository = {
      bookTicketsAtomically: vi.fn(),
      cancelBookingAtomically: vi.fn(),
      findById: vi.fn(),
      findByUserId: vi.fn(),
      countConfirmedBookings: vi.fn()
    };
    const eventRepo = {
      findById: vi.fn()
    } as unknown as IEventRepository;

    const service = new BookingService(bookingRepo, eventRepo, clock);

    expect(() => service.bookTickets('user-1', 'evt-1', { tickets: 0 })).toThrow(ValidationError);
    expect(() => service.bookTickets('user-1', 'evt-1', { tickets: 1.5 })).toThrow(ValidationError);
    expect(() => service.bookTickets('user-1', 'evt-1', {})).toThrow(ValidationError);
    expect(bookingRepo.bookTicketsAtomically).not.toHaveBeenCalled();
  });

  it('maps cents to decimals and sets canCancel accurately on user bookings', () => {
    const bookingRepo: IBookingRepository = {
      bookTicketsAtomically: vi.fn(() => sampleBooking),
      cancelBookingAtomically: vi.fn(),
      findById: vi.fn(),
      findByUserId: vi.fn(() => [
        sampleBooking,
        { ...sampleBooking, id: 'bk-2', status: 'cancelled' },
        { ...sampleBooking, id: 'bk-3', eventDateTime: '2026-12-10T10:00:00.000Z' }
      ]),
      countConfirmedBookings: vi.fn()
    };
    const eventRepo = {
      findById: vi.fn(() => ({ ...sampleEvent, seatsAvailable: 8 }))
    } as unknown as IEventRepository;

    const service = new BookingService(bookingRepo, eventRepo, clock);
    const list = service.getUserBookings('user-1');

    expect(list).toHaveLength(3);
    expect(list[0]?.unitPrice).toBe(49.99);
    expect(list[0]?.totalPrice).toBe(99.98);
    expect(list[0]?.canCancel).toBe(true);
    expect(list[1]?.canCancel).toBe(false);
    expect(list[2]?.canCancel).toBe(false);
  });
});
