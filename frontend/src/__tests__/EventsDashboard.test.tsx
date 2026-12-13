import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventsDashboard } from '../pages/EventsDashboard';
import type { EventItem } from '../types';

const futureIso = new Date(Date.now() + 86400_000 * 7).toISOString();
const pastIso = new Date(Date.now() - 86400_000 * 2).toISOString();

const sampleEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CON-01',
    name: 'Midnight Pulse Concert',
    venue: 'Starlight Dome',
    category: 'concert',
    region: 'outside_india',
    dateTime: futureIso,
    ticketPrice: 75,
    seatsAvailable: 42,
    totalSeats: 100,
    description: 'Live electronic showcase',
    createdAt: futureIso,
    updatedAt: futureIso
  },
  {
    id: 'evt-2',
    eventCode: 'SPRT-02',
    name: 'Championship Finals',
    venue: 'National Arena',
    category: 'sports',
    region: 'india',
    dateTime: futureIso,
    ticketPrice: 120,
    seatsAvailable: 0,
    totalSeats: 200,
    description: 'Sold out finals',
    createdAt: futureIso,
    updatedAt: futureIso
  },
  {
    id: 'evt-3',
    eventCode: 'OLD-03',
    name: 'Already Started Gala',
    venue: 'City Hall',
    category: 'theatre',
    region: 'outside_india',
    dateTime: pastIso,
    ticketPrice: 50,
    seatsAvailable: 12,
    totalSeats: 50,
    description: 'Started event',
    createdAt: pastIso,
    updatedAt: pastIso
  }
];

describe('Component: EventsDashboard', () => {
  it('renders upcoming events and disables Book button when sold out or already started', () => {
    render(
      <EventsDashboard
        events={sampleEvents}
        loading={false}
        onSearch={vi.fn()}
        onResetFilters={vi.fn()}
        onBookClick={vi.fn()}
        onDetailsClick={vi.fn()}
      />
    );

    expect(screen.getAllByText('Midnight Pulse Concert').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Championship Finals')).toBeInTheDocument();
    expect(screen.getByText('Already Started Gala')).toBeInTheDocument();

    const activeBookBtn = screen.getByRole('button', {
      name: /book tickets for midnight pulse concert/i
    });
    expect(activeBookBtn).toBeEnabled();

    const soldOutBtn = screen.getByRole('button', {
      name: /championship finals is sold out/i
    });
    expect(soldOutBtn).toBeDisabled();

    const startedBtn = screen.getByRole('button', {
      name: /already started gala has already started/i
    });
    expect(startedBtn).toBeDisabled();
  });

  it('triggers search callback when filtering by category chip or query', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();

    render(
      <EventsDashboard
        events={sampleEvents}
        loading={false}
        onSearch={onSearch}
        onResetFilters={vi.fn()}
        onBookClick={vi.fn()}
        onDetailsClick={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: /^concert$/i }));
    expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ category: 'concert' }));

    await user.click(screen.getByRole('button', { name: /^in india$/i }));
    expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ region: 'india' }));

    await user.click(screen.getByRole('button', { name: /^outside india$/i }));
    expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ region: 'outside_india' }));
  });
});
