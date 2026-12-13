import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import type { BookingItem } from '../types';

const futureIso = new Date(Date.now() + 86400_000 * 6).toISOString();

const bookings: BookingItem[] = [
  {
    id: 'bk-1',
    bookingReference: 'BK-ALPHA1',
    userId: 'u-1',
    eventId: 'evt-1',
    eventCode: 'CON-01',
    eventName: 'Velvet Jazz Sessions',
    eventVenue: 'Skyline Conservatory',
    eventCategory: 'concert',
    eventDateTime: futureIso,
    tickets: 2,
    unitPrice: 45,
    totalPrice: 90,
    bookedAt: futureIso,
    status: 'confirmed',
    cancelledAt: null,
    canCancel: true
  },
  {
    id: 'bk-2',
    bookingReference: 'BK-BETA22',
    userId: 'u-1',
    eventId: 'evt-2',
    eventCode: 'THTR-02',
    eventName: 'Cancelled Play',
    eventVenue: 'Royal Lyric',
    eventCategory: 'theatre',
    eventDateTime: futureIso,
    tickets: 1,
    unitPrice: 80,
    totalPrice: 80,
    bookedAt: futureIso,
    status: 'cancelled',
    cancelledAt: futureIso,
    canCancel: false
  }
];

describe('Component: MyBookingsPage', () => {
  it('renders cancel action only for cancellable bookings and invokes onCancel after confirmation', async () => {
    const user = userEvent.setup();
    const onCancelBooking = vi.fn().mockResolvedValue(undefined);

    render(
      <MyBookingsPage
        bookings={bookings}
        loading={false}
        onCancelBooking={onCancelBooking}
        onExploreEvents={vi.fn()}
      />
    );

    expect(screen.getByText('Velvet Jazz Sessions')).toBeInTheDocument();
    expect(screen.getByText('Cancelled Play')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]!);
    const confirmCancel = await screen.findByRole('button', { name: /yes, cancel tickets/i });
    await user.click(confirmCancel);

    expect(onCancelBooking).toHaveBeenCalledWith('bk-1');
  });
});
