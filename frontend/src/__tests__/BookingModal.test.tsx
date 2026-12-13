import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingModal } from '../components/BookingModal';
import type { EventItem } from '../types';

const futureIso = new Date(Date.now() + 86400_000 * 5).toISOString();

const mockEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CON-101',
  name: 'Neon Symphony',
  venue: 'Opera Hall',
  category: 'concert',
  region: 'outside_india',
  dateTime: futureIso,
  ticketPrice: 49.5,
  seatsAvailable: 4,
  totalSeats: 100,
  description: 'Orchestral synth night',
  createdAt: futureIso,
  updatedAt: futureIso
};

describe('Component: BookingModal', () => {
  it('updates total price dynamically as ticket quantity changes and confirms booking', async () => {
    const user = userEvent.setup();
    const onConfirmBook = vi.fn().mockResolvedValue({
      booking: {
        id: 'bk-1',
        bookingReference: 'BK-9F4A12',
        userId: 'u-1',
        eventId: 'evt-1',
        eventCode: 'CON-101',
        eventName: 'Neon Symphony',
        eventVenue: 'Opera Hall',
        eventCategory: 'concert',
        eventDateTime: futureIso,
        tickets: 3,
        unitPrice: 49.5,
        totalPrice: 148.5,
        bookedAt: futureIso,
        status: 'confirmed',
        cancelledAt: null,
        canCancel: true
      }
    });

    render(
      <BookingModal
        event={mockEvent}
        onClose={vi.fn()}
        onConfirmBook={onConfirmBook}
        onGoToBookings={vi.fn()}
      />
    );

    expect(screen.getAllByText('$49.50').length).toBeGreaterThanOrEqual(1);

    const incrementBtn = screen.getByRole('button', { name: /increase tickets/i });
    await user.click(incrementBtn);
    await user.click(incrementBtn);

    expect(screen.getByText('$148.50')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(onConfirmBook).toHaveBeenCalledWith('evt-1', 3);
    expect(await screen.findByText('BK-9F4A12')).toBeInTheDocument();
  });
});
