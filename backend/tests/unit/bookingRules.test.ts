import { describe, it, expect } from 'vitest';
import {
  validateTicketCount,
  assertBookableEvent,
  calculateBookingTotalCents,
  assertCanCancelBooking
} from '../../src/domain/bookingRules.js';
import { ConflictError, ForbiddenError, ValidationError } from '../../src/domain/errors.js';

describe('Domain: Booking & Cancellation Rules', () => {
  const futureDate = '2026-12-30T20:00:00.000Z';
  const now = new Date('2026-12-15T12:00:00.000Z');
  const pastDate = '2026-12-10T20:00:00.000Z';

  describe('validateTicketCount', () => {
    it('accepts positive whole integers >= 1', () => {
      expect(validateTicketCount(1)).toBe(1);
      expect(validateTicketCount(4)).toBe(4);
    });

    it('rejects 0, negative numbers, decimals, and non-numbers', () => {
      expect(() => validateTicketCount(0)).toThrow(ValidationError);
      expect(() => validateTicketCount(-2)).toThrow(ValidationError);
      expect(() => validateTicketCount(1.5)).toThrow(ValidationError);
      expect(() => validateTicketCount('2')).toThrow(ValidationError);
      expect(() => validateTicketCount(null)).toThrow(ValidationError);
    });
  });

  describe('assertBookableEvent', () => {
    it('allows booking when event is upcoming and has enough seats', () => {
      expect(() =>
        assertBookableEvent({ dateTime: futureDate, seatsAvailable: 5 }, 3, now)
      ).not.toThrow();
    });

    it('rejects past or already-started events', () => {
      expect(() =>
        assertBookableEvent({ dateTime: pastDate, seatsAvailable: 10 }, 1, now)
      ).toThrow(ValidationError);
      expect(() =>
        assertBookableEvent({ dateTime: now.toISOString(), seatsAvailable: 10 }, 1, now)
      ).toThrow(ValidationError);
    });

    it('rejects booking when requested tickets exceed seats available', () => {
      expect(() =>
        assertBookableEvent({ dateTime: futureDate, seatsAvailable: 2 }, 3, now)
      ).toThrow(ConflictError);
      expect(() =>
        assertBookableEvent({ dateTime: futureDate, seatsAvailable: 0 }, 1, now)
      ).toThrow(ConflictError);
    });
  });

  describe('calculateBookingTotalCents', () => {
    it('multiplies unit price cents by ticket count accurately', () => {
      expect(calculateBookingTotalCents(4999, 3)).toBe(14997);
    });
  });

  describe('assertCanCancelBooking', () => {
    const activeBooking = {
      id: 'bk-1',
      userId: 'user-1',
      status: 'confirmed' as const,
      eventDateTime: futureDate
    };

    it('allows booking owner to cancel confirmed booking before event starts', () => {
      expect(() => assertCanCancelBooking(activeBooking, 'user-1', now)).not.toThrow();
    });

    it('rejects cancellation by a different user (even another user or admin)', () => {
      expect(() => assertCanCancelBooking(activeBooking, 'user-2', now)).toThrow(ForbiddenError);
    });

    it('rejects cancelling an already cancelled booking', () => {
      expect(() =>
        assertCanCancelBooking({ ...activeBooking, status: 'cancelled' }, 'user-1', now)
      ).toThrow(ConflictError);
    });

    it('rejects cancellation once the event has started or passed', () => {
      expect(() =>
        assertCanCancelBooking({ ...activeBooking, eventDateTime: pastDate }, 'user-1', now)
      ).toThrow(ValidationError);
      expect(() =>
        assertCanCancelBooking({ ...activeBooking, eventDateTime: now.toISOString() }, 'user-1', now)
      ).toThrow(ValidationError);
    });
  });
});
