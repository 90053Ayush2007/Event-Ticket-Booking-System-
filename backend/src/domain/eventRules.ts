import { ValidationError } from './errors.js';
import type { EventRegion } from './types.js';

export interface ValidatedCreateEvent {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  region: EventRegion;
  dateTime: string;
  ticketPriceCents: number;
  seatsAvailable: number;
  description: string;
}

export interface ValidatedUpdateEvent {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  region?: EventRegion;
  dateTime?: string;
  ticketPriceCents?: number;
  seatsAvailable?: number;
  description?: string;
}

const INDIA_VENUE_PATTERN =
  /\b(india|mumbai|delhi|new delhi|bengaluru|bangalore|hyderabad|chennai|pune|kolkata|ahmedabad|jaipur|kochi|goa|chandigarh|lucknow|indore|surat|nagpur|noida|gurugram|gurgaon|guwahati|bhubaneswar|thiruvananthapuram)\b/i;

/**
 * Infers whether an event takes place in India or outside India from its venue string.
 */
export function inferEventRegion(venue: string): EventRegion {
  return INDIA_VENUE_PATTERN.test(venue) ? 'india' : 'outside_india';
}

/**
 * Validates and normalizes an explicit region identifier.
 */
export function parseEventRegion(value: unknown): EventRegion {
  if (typeof value !== 'string') {
    throw new ValidationError("region must be 'india' or 'outside_india'");
  }
  const normalized = value.trim().toLowerCase();
  if (normalized === 'india' || normalized === 'in_india') {
    return 'india';
  }
  if (
    normalized === 'outside_india' ||
    normalized === 'outside' ||
    normalized === 'international'
  ) {
    return 'outside_india';
  }
  throw new ValidationError("region must be 'india' or 'outside_india'");
}

/**
 * Converts a decimal ticket price to exact integer cents to avoid IEEE-754 precision errors.
 */
export function toCents(price: unknown): number {
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    throw new ValidationError('ticketPrice must be a non-negative number');
  }
  return Math.round(price * 100);
}

/**
 * Converts integer cents back to a two-decimal currency number.
 */
export function fromCents(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

function requireNonEmptyString(value: unknown, field: string, maxLength = 200): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${field} is required and must be a non-empty string`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new ValidationError(`${field} must not exceed ${maxLength} characters`);
  }
  return trimmed;
}

function parseIsoDateTime(value: unknown, field = 'dateTime'): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${field} is required`);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${field} must be a valid ISO-8601 date and time`);
  }
  return parsed.toISOString();
}

function validateWholeSeats(value: unknown, minValue: number, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < minValue) {
    throw new ValidationError(`${field} must be a whole number of at least ${minValue}`);
  }
  return value;
}

/**
 * Validates and normalizes an incoming event creation payload.
 */
export function validateCreateEventInput(raw: Record<string, unknown>): ValidatedCreateEvent {
  const eventCode = requireNonEmptyString(raw.eventCode, 'eventCode', 64);
  const name = requireNonEmptyString(raw.name, 'name', 160);
  const venue = requireNonEmptyString(raw.venue, 'venue', 200);
  const category = requireNonEmptyString(raw.category, 'category', 60).toLowerCase();
  const region =
    raw.region !== undefined && raw.region !== null && raw.region !== ''
      ? parseEventRegion(raw.region)
      : inferEventRegion(venue);
  const dateTime = parseIsoDateTime(raw.dateTime, 'dateTime');
  const ticketPriceCents = toCents(raw.ticketPrice);
  const seatsAvailable = validateWholeSeats(raw.seatsAvailable, 0, 'seatsAvailable');

  let description = '';
  if (raw.description !== undefined && raw.description !== null) {
    if (typeof raw.description !== 'string') {
      throw new ValidationError('description must be a string');
    }
    description = raw.description.trim().slice(0, 2000);
  }

  return {
    eventCode,
    name,
    venue,
    category,
    region,
    dateTime,
    ticketPriceCents,
    seatsAvailable,
    description
  };
}

/**
 * Validates and normalizes a partial or full event update payload.
 */
export function validateUpdateEventInput(raw: Record<string, unknown>): ValidatedUpdateEvent {
  const updates: ValidatedUpdateEvent = {};

  if (raw.eventCode !== undefined) {
    updates.eventCode = requireNonEmptyString(raw.eventCode, 'eventCode', 64);
  }
  if (raw.name !== undefined) {
    updates.name = requireNonEmptyString(raw.name, 'name', 160);
  }
  if (raw.venue !== undefined) {
    updates.venue = requireNonEmptyString(raw.venue, 'venue', 200);
  }
  if (raw.category !== undefined) {
    updates.category = requireNonEmptyString(raw.category, 'category', 60).toLowerCase();
  }
  if (raw.region !== undefined) {
    updates.region = parseEventRegion(raw.region);
  }
  if (raw.dateTime !== undefined) {
    updates.dateTime = parseIsoDateTime(raw.dateTime, 'dateTime');
  }
  if (raw.ticketPrice !== undefined) {
    updates.ticketPriceCents = toCents(raw.ticketPrice);
  }
  if (raw.seatsAvailable !== undefined) {
    updates.seatsAvailable = validateWholeSeats(raw.seatsAvailable, 0, 'seatsAvailable');
  }
  if (raw.description !== undefined) {
    if (typeof raw.description !== 'string') {
      throw new ValidationError('description must be a string');
    }
    updates.description = raw.description.trim().slice(0, 2000);
  }

  if (Object.keys(updates).length === 0) {
    throw new ValidationError('At least one event field must be provided for update');
  }

  return updates;
}

/**
 * Validates seat addition payload (`{ seats: number }`).
 */
export function validateAddSeatsInput(raw: Record<string, unknown>): number {
  return validateWholeSeats(raw.seats, 1, 'seats');
}
