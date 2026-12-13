import { describe, it, expect, vi } from 'vitest';
import { EventService } from '../../src/services/eventService.js';
import { ConflictError, NotFoundError, ValidationError } from '../../src/domain/errors.js';
import type { IEventRepository } from '../../src/repositories/interfaces.js';
import type { Clock } from '../../src/domain/clock.js';
import type { EventRecord } from '../../src/domain/types.js';

function makeEventRecord(overrides: Partial<EventRecord> = {}): EventRecord {
  return {
    id: 'evt-1',
    eventCode: 'EVT-101',
    name: 'Symphony Under Stars',
    venue: 'Central Amphitheatre',
    category: 'concert',
    region: 'outside_india',
    dateTime: '2026-12-25T19:00:00.000Z',
    ticketPriceCents: 6500,
    seatsAvailable: 100,
    totalSeats: 100,
    description: 'Outdoor philharmonic concert',
    createdAt: '2026-12-13T10:00:00.000Z',
    updatedAt: '2026-12-13T10:00:00.000Z',
    ...overrides
  };
}

describe('Unit: EventService', () => {
  const fixedClock: Clock = {
    now: () => new Date('2026-12-13T12:00:00.000Z')
  };

  const createRepo = (initial: EventRecord[] = []): IEventRepository => {
    const items = [...initial];
    return {
      create: vi.fn((params) => {
        if (items.some((e) => e.eventCode.toLowerCase() === params.eventCode.toLowerCase())) {
          throw new ConflictError(`Event code '${params.eventCode}' already exists`);
        }
        const created = makeEventRecord({ ...params, totalSeats: params.seatsAvailable, id: `evt-${items.length + 1}` });
        items.push(created);
        return created;
      }),
      findById: vi.fn((id) => items.find((e) => e.id === id) ?? null),
      findByCode: vi.fn((code) => items.find((e) => e.eventCode.toLowerCase() === code.toLowerCase()) ?? null),
      listUpcoming: vi.fn((nowIso) => items.filter((e) => e.dateTime > nowIso)),
      listAll: vi.fn(() => items),
      search: vi.fn(() => items),
      update: vi.fn((id, updates) => {
        const idx = items.findIndex((e) => e.id === id);
        if (idx === -1) return null;
        items[idx] = { ...items[idx]!, ...updates };
        return items[idx]!;
      }),
      addSeats: vi.fn((id, seats) => {
        const idx = items.findIndex((e) => e.id === id);
        if (idx === -1) return null;
        items[idx] = {
          ...items[idx]!,
          seatsAvailable: items[idx]!.seatsAvailable + seats,
          totalSeats: items[idx]!.totalSeats + seats
        };
        return items[idx]!;
      }),
      deleteById: vi.fn((id) => items.some((e) => e.id === id)),
      countEvents: vi.fn(() => items.length)
    };
  };

  it('maps stored cents back to decimal ticketPrice in PublicEvent', () => {
    const repo = createRepo();
    const service = new EventService(repo, fixedClock);

    const created = service.createEvent({
      eventCode: 'EVT-101',
      name: 'Symphony Under Stars',
      venue: 'Central Amphitheatre',
      category: 'Concert',
      dateTime: '2026-12-25T19:00:00.000Z',
      ticketPrice: 65.5,
      seatsAvailable: 100
    });

    expect(created.ticketPrice).toBe(65.5);
    expect(created.category).toBe('concert');
  });

  it('rejects search when minPrice > maxPrice or invalid price/date query params', () => {
    const repo = createRepo();
    const service = new EventService(repo, fixedClock);

    expect(() => service.searchEvents({ minPrice: '100', maxPrice: '50' })).toThrow(ValidationError);
    expect(() => service.searchEvents({ minPrice: 'abc' })).toThrow(ValidationError);
    expect(() => service.searchEvents({ startDate: 'invalid-date' })).toThrow(ValidationError);
    expect(() => service.searchEvents({ region: 'antarctica' })).toThrow(ValidationError);
    expect(() =>
      service.searchEvents({
        startDate: '2026-12-30',
        endDate: '2026-12-20'
      })
    ).toThrow(ValidationError);
  });

  it('throws NotFoundError when updating, adding seats to, or deleting missing events', () => {
    const repo = createRepo();
    const service = new EventService(repo, fixedClock);

    expect(() => service.updateEvent('missing', { name: 'New' })).toThrow(NotFoundError);
    expect(() => service.addSeats('missing', { seats: 25 })).toThrow(NotFoundError);
    expect(() => service.deleteEvent('missing')).toThrow(NotFoundError);
  });
});
