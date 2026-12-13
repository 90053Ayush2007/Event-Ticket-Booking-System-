import { describe, it, expect } from 'vitest';
import {
  validateCreateEventInput,
  validateUpdateEventInput,
  validateAddSeatsInput,
  inferEventRegion,
  toCents,
  fromCents
} from '../../src/domain/eventRules.js';
import { ValidationError } from '../../src/domain/errors.js';

describe('Domain: Event Rules & Price Precision', () => {
  describe('Monetary Cents Conversion', () => {
    it('converts decimal prices accurately without IEEE-754 drift', () => {
      expect(toCents(49.99)).toBe(4999);
      expect(fromCents(4999 * 3)).toBe(149.97);
    });

    it('rejects negative or NaN prices', () => {
      expect(() => toCents(-10)).toThrow(ValidationError);
      expect(() => toCents(Number.NaN)).toThrow(ValidationError);
    });
  });

  describe('validateCreateEventInput', () => {
    const validPayload = {
      eventCode: '  EVT-2026-001  ',
      name: '  Neon Horizon Live  ',
      venue: 'Grand Arena',
      category: 'Concert',
      dateTime: '2026-12-30T19:30:00.000Z',
      ticketPrice: 75.5,
      seatsAvailable: 120
    };

    it('normalizes and validates a valid event payload', () => {
      const normalized = validateCreateEventInput(validPayload);
      expect(normalized).toEqual({
        eventCode: 'EVT-2026-001',
        name: 'Neon Horizon Live',
        venue: 'Grand Arena',
        category: 'concert',
        dateTime: '2026-12-30T19:30:00.000Z',
        ticketPriceCents: 7550,
        seatsAvailable: 120,
        description: '',
        region: 'outside_india'
      });
    });

    it('infers or accepts explicit india and outside_india region values', () => {
      expect(inferEventRegion('Wankhede Stadium, Mumbai, India')).toBe('india');
      expect(inferEventRegion('BIEC, Bengaluru')).toBe('india');
      expect(inferEventRegion('Starlight Dome Arena, Austin')).toBe('outside_india');

      const inferredIndia = validateCreateEventInput({
        ...validPayload,
        venue: 'Jio World Garden, Mumbai, India'
      });
      expect(inferredIndia.region).toBe('india');

      const explicitIndia = validateCreateEventInput({
        ...validPayload,
        region: 'india'
      });
      expect(explicitIndia.region).toBe('india');

      expect(() =>
        validateCreateEventInput({ ...validPayload, region: 'mars' })
      ).toThrow(ValidationError);
    });

    it('rejects missing or blank eventCode, name, venue, or category', () => {
      expect(() => validateCreateEventInput({ ...validPayload, eventCode: '   ' })).toThrow(ValidationError);
      expect(() => validateCreateEventInput({ ...validPayload, name: '' })).toThrow(ValidationError);
      expect(() => validateCreateEventInput({ ...validPayload, venue: '' })).toThrow(ValidationError);
      expect(() => validateCreateEventInput({ ...validPayload, category: '' })).toThrow(ValidationError);
    });

    it('rejects invalid dateTime strings', () => {
      expect(() => validateCreateEventInput({ ...validPayload, dateTime: 'not-a-date' })).toThrow(ValidationError);
    });

    it('rejects fractional or negative seatsAvailable', () => {
      expect(() => validateCreateEventInput({ ...validPayload, seatsAvailable: -1 })).toThrow(ValidationError);
      expect(() => validateCreateEventInput({ ...validPayload, seatsAvailable: 10.5 })).toThrow(ValidationError);
    });

    it('rejects negative ticketPrice', () => {
      expect(() => validateCreateEventInput({ ...validPayload, ticketPrice: -0.01 })).toThrow(ValidationError);
    });
  });

  describe('validateUpdateEventInput', () => {
    it('allows partial updates with valid fields', () => {
      const updates = validateUpdateEventInput({
        name: '  Updated Title  ',
        ticketPrice: 99.99
      });
      expect(updates).toEqual({
        name: 'Updated Title',
        ticketPriceCents: 9999
      });
    });

    it('rejects empty update payloads', () => {
      expect(() => validateUpdateEventInput({})).toThrow(ValidationError);
    });
  });

  describe('validateAddSeatsInput', () => {
    it('accepts positive whole integers', () => {
      expect(validateAddSeatsInput({ seats: 50 })).toBe(50);
    });

    it('rejects zero, negative, fractional, or non-numeric seat counts', () => {
      expect(() => validateAddSeatsInput({ seats: 0 })).toThrow(ValidationError);
      expect(() => validateAddSeatsInput({ seats: -5 })).toThrow(ValidationError);
      expect(() => validateAddSeatsInput({ seats: 4.5 })).toThrow(ValidationError);
      expect(() => validateAddSeatsInput({ seats: '50' })).toThrow(ValidationError);
    });
  });
});
