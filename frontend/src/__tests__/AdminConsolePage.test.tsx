import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminConsolePage } from '../pages/AdminConsolePage';
import type { EventItem } from '../types';

const futureIso = new Date(Date.now() + 86400_000 * 10).toISOString();

const adminEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CONF-2026',
    name: 'Craftsmanship Summit',
    venue: 'Expo Center',
    category: 'conference',
    region: 'india',
    dateTime: futureIso,
    ticketPrice: 150,
    seatsAvailable: 20,
    totalSeats: 100,
    description: 'Engineering conference',
    createdAt: futureIso,
    updatedAt: futureIso
  }
];

describe('Component: AdminConsolePage', () => {
  it('supports adding seats and creating or deleting an event', async () => {
    const user = userEvent.setup();
    const onAddSeats = vi.fn().mockResolvedValue(undefined);
    const onCreateEvent = vi.fn().mockResolvedValue(undefined);
    const onUpdateEvent = vi.fn().mockResolvedValue(undefined);
    const onDeleteEvent = vi.fn().mockResolvedValue(undefined);

    render(
      <AdminConsolePage
        events={adminEvents}
        loading={false}
        onCreateEvent={onCreateEvent}
        onUpdateEvent={onUpdateEvent}
        onDeleteEvent={onDeleteEvent}
        onAddSeats={onAddSeats}
      />
    );

    // Add seats workflow
    await user.click(screen.getByRole('button', { name: /add seats for craftsmanship summit/i }));
    await user.click(screen.getByRole('button', { name: /\+50/i }));
    await user.click(screen.getByRole('button', { name: /apply seat top-up/i }));

    expect(onAddSeats).toHaveBeenCalledWith('evt-1', 50);

    // Delete event workflow
    await user.click(screen.getByRole('button', { name: /delete craftsmanship summit/i }));
    await user.click(screen.getByRole('button', { name: /confirm delete/i }));
    expect(onDeleteEvent).toHaveBeenCalledWith('evt-1');
  });

  it('creates a new event via the Create Event modal', async () => {
    const user = userEvent.setup();
    const onCreateEvent = vi.fn().mockResolvedValue(undefined);

    render(
      <AdminConsolePage
        events={adminEvents}
        loading={false}
        onCreateEvent={onCreateEvent}
        onUpdateEvent={vi.fn().mockResolvedValue(undefined)}
        onDeleteEvent={vi.fn().mockResolvedValue(undefined)}
        onAddSeats={vi.fn().mockResolvedValue(undefined)}
      />
    );

    await user.click(screen.getByRole('button', { name: /create event/i }));
    await user.type(screen.getByLabelText(/event code/i), 'NEW-777');
    await user.type(screen.getByLabelText(/event name/i), 'Summer Tech Night');
    await user.type(screen.getByLabelText(/venue/i), 'Silicon Hall, Bengaluru, India');
    await user.selectOptions(screen.getByLabelText(/location region/i), 'india');
    await user.click(screen.getByRole('button', { name: /^publish event$/i }));

    expect(onCreateEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventCode: 'NEW-777',
        name: 'Summer Tech Night',
        venue: 'Silicon Hall, Bengaluru, India',
        region: 'india'
      })
    );
  });
});
