import type { Clock } from '../domain/clock.js';
import { NotFoundError, ValidationError } from '../domain/errors.js';
import {
  fromCents,
  toCents,
  validateAddSeatsInput,
  validateCreateEventInput,
  validateUpdateEventInput
} from '../domain/eventRules.js';
import type { EventRecord, EventSearchFilters, PublicEvent } from '../domain/types.js';
import type { IEventRepository } from '../repositories/interfaces.js';

export interface SearchEventsQuery {
  q?: string;
  query?: string;
  name?: string;
  venue?: string;
  category?: string;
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
    const filters: EventSearchFilters = {};

    const searchText = rawQuery.q ?? rawQuery.query;
    if (typeof searchText === 'string' && searchText.trim().length > 0) {
      filters.query = searchText.trim();
    }

    if (typeof rawQuery.name === 'string' && rawQuery.name.trim().length > 0) {
      filters.name = rawQuery.name.trim();
    }

    if (typeof rawQuery.venue === 'string' && rawQuery.venue.trim().length > 0) {
      filters.venue = rawQuery.venue.trim();
    }

    if (typeof rawQuery.category === 'string' && rawQuery.category.trim().length > 0) {
      filters.category = rawQuery.category.trim();
    }

    const startRaw = rawQuery.startDate ?? rawQuery.fromDate;
    const endRaw = rawQuery.endDate ?? rawQuery.toDate;

    if (typeof startRaw === 'string' && startRaw.trim().length > 0) {
      filters.startDate = parseDateBoundary(startRaw, false, 'startDate');
    }
    if (typeof endRaw === 'string' && endRaw.trim().length > 0) {
      filters.endDate = parseDateBoundary(endRaw, true, 'endDate');
    }
    if (
      filters.startDate &&
      filters.endDate &&
      new Date(filters.startDate).getTime() > new Date(filters.endDate).getTime()
    ) {
      throw new ValidationError('startDate cannot be later than endDate');
    }

    if (typeof rawQuery.minPrice === 'string' && rawQuery.minPrice.trim().length > 0) {
      filters.minPriceCents = parsePriceBoundary(rawQuery.minPrice, 'minPrice');
    }
    if (typeof rawQuery.maxPrice === 'string' && rawQuery.maxPrice.trim().length > 0) {
      filters.maxPriceCents = parsePriceBoundary(rawQuery.maxPrice, 'maxPrice');
    }
    if (
      filters.minPriceCents !== undefined &&
      filters.maxPriceCents !== undefined &&
      filters.minPriceCents > filters.maxPriceCents
    ) {
      throw new ValidationError('minPrice cannot exceed maxPrice');
    }

    if (rawQuery.availableOnly === 'true') {
      filters.availableOnly = true;
    }

    if (allowPastForAdmin && rawQuery.includePast === 'true') {
      filters.includePast = true;
    }

    if (typeof rawQuery.sort === 'string' && VALID_SORTS.has(rawQuery.sort)) {
      filters.sort = rawQuery.sort as EventSearchFilters['sort'];
    }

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
