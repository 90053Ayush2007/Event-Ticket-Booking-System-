import type { Clock } from '../domain/clock.js';
import { NotFoundError, ValidationError } from '../domain/errors.js';
import {
  fromCents,
  parseEventRegion,
  toCents,
  validateAddSeatsInput,
  validateCreateEventInput,
  validateUpdateEventInput
} from '../domain/eventRules.js';
import type { EventRecord, EventRegion, EventSearchFilters, PublicEvent } from '../domain/types.js';
import type { IEventRepository } from '../repositories/interfaces.js';

export interface SearchEventsQuery {
  q?: string;
  query?: string;
  name?: string;
  venue?: string;
  category?: string;
  region?: string;
  startDate?: string;
  endDate?: string;
  fromDate?: string;
  toDate?: string;
  minPrice?: string;
  maxPrice?: string;
  availableOnly?: string;
  includePast?: string;
  sort?: string;
}

export function toPublicEvent(record: EventRecord): PublicEvent {
  return {
    id: record.id,
    eventCode: record.eventCode,
    name: record.name,
    venue: record.venue,
    category: record.category,
    region: record.region,
    dateTime: record.dateTime,
    ticketPrice: fromCents(record.ticketPriceCents),
    seatsAvailable: record.seatsAvailable,
    totalSeats: record.totalSeats,
    description: record.description,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  };
}

function parseDateBoundary(raw: string, isEndBoundary: boolean, fieldName: string): string {
  const trimmed = raw.trim();
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
  const candidate = isDateOnly
    ? `${trimmed}T${isEndBoundary ? '23:59:59.999' : '00:00:00.000'}Z`
    : trimmed;

  const parsed = new Date(candidate);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${fieldName} must be a valid ISO date`);
  }
  return parsed.toISOString();
}

function parsePriceBoundary(raw: string, fieldName: string): number {
  const numeric = Number(raw);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new ValidationError(`${fieldName} must be a non-negative number`);
  }
  return toCents(numeric);
}

const VALID_SORTS = new Set(['date_asc', 'date_desc', 'price_asc', 'price_desc', 'seats_desc']);

function trimmedOrUndefined(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function parseDateRangeFilters(rawQuery: SearchEventsQuery): {
  startDate?: string;
  endDate?: string;
} {
  const startRaw = trimmedOrUndefined(rawQuery.startDate ?? rawQuery.fromDate);
  const endRaw = trimmedOrUndefined(rawQuery.endDate ?? rawQuery.toDate);

  const startDate = startRaw ? parseDateBoundary(startRaw, false, 'startDate') : undefined;
  const endDate = endRaw ? parseDateBoundary(endRaw, true, 'endDate') : undefined;

  if (startDate && endDate && new Date(startDate).getTime() > new Date(endDate).getTime()) {
    throw new ValidationError('startDate cannot be later than endDate');
  }

  return { startDate, endDate };
}

function parsePriceRangeFilters(rawQuery: SearchEventsQuery): {
  minPriceCents?: number;
  maxPriceCents?: number;
} {
  const minRaw = trimmedOrUndefined(rawQuery.minPrice);
  const maxRaw = trimmedOrUndefined(rawQuery.maxPrice);

  const minPriceCents = minRaw ? parsePriceBoundary(minRaw, 'minPrice') : undefined;
  const maxPriceCents = maxRaw ? parsePriceBoundary(maxRaw, 'maxPrice') : undefined;

  if (
    minPriceCents !== undefined &&
    maxPriceCents !== undefined &&
    minPriceCents > maxPriceCents
  ) {
    throw new ValidationError('minPrice cannot exceed maxPrice');
  }

  return { minPriceCents, maxPriceCents };
}

function parseRegionFilter(rawRegion: unknown): EventRegion | undefined {
  const value = trimmedOrUndefined(rawRegion);
  if (!value || value.toLowerCase() === 'all') {
    return undefined;
  }
  return parseEventRegion(value);
}

function parseSearchFilters(
  rawQuery: SearchEventsQuery,
  allowPastForAdmin: boolean
): EventSearchFilters {
  const dateRange = parseDateRangeFilters(rawQuery);
  const priceRange = parsePriceRangeFilters(rawQuery);
  const region = parseRegionFilter(rawQuery.region);
  const sort =
    typeof rawQuery.sort === 'string' && VALID_SORTS.has(rawQuery.sort)
      ? (rawQuery.sort as EventSearchFilters['sort'])
      : undefined;

  return {
    query: trimmedOrUndefined(rawQuery.q ?? rawQuery.query),
    name: trimmedOrUndefined(rawQuery.name),
    venue: trimmedOrUndefined(rawQuery.venue),
    category: trimmedOrUndefined(rawQuery.category),
    region,
    ...dateRange,
    ...priceRange,
    availableOnly: rawQuery.availableOnly === 'true' ? true : undefined,
    includePast: allowPastForAdmin && rawQuery.includePast === 'true' ? true : undefined,
    sort
  };
}

export class EventService {
  constructor(
    private readonly eventRepository: IEventRepository,
    private readonly clock: Clock
  ) {}

  createEvent(rawPayload: Record<string, unknown>): PublicEvent {
    const validated = validateCreateEventInput(rawPayload);
    const created = this.eventRepository.create(validated);
    return toPublicEvent(created);
  }

  listUpcomingEvents(): PublicEvent[] {
    const nowIso = this.clock.now().toISOString();
    return this.eventRepository.listUpcoming(nowIso).map(toPublicEvent);
  }

  listAllEventsForAdmin(): PublicEvent[] {
    return this.eventRepository.listAll().map(toPublicEvent);
  }

  getEventById(id: string): PublicEvent {
    const event = this.eventRepository.findById(id);
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return toPublicEvent(event);
  }

  searchEvents(rawQuery: SearchEventsQuery, allowPastForAdmin = false): PublicEvent[] {
    const filters = parseSearchFilters(rawQuery, allowPastForAdmin);
    const nowIso = this.clock.now().toISOString();
    return this.eventRepository.search(filters, nowIso).map(toPublicEvent);
  }

  updateEvent(id: string, rawPayload: Record<string, unknown>): PublicEvent {
    const validated = validateUpdateEventInput(rawPayload);
    const updated = this.eventRepository.update(id, validated);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return toPublicEvent(updated);
  }

  addSeats(id: string, rawPayload: Record<string, unknown>): PublicEvent {
    const seatsToAdd = validateAddSeatsInput(rawPayload);
    const updated = this.eventRepository.addSeats(id, seatsToAdd);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return toPublicEvent(updated);
  }

  deleteEvent(id: string): void {
    const deleted = this.eventRepository.deleteById(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }
}
