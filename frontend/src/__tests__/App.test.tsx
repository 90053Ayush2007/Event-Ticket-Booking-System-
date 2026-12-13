import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { apiClient } from '../api/client';
import type { BookingItem, EventItem, User } from '../types';

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client');
  return {
    ...actual,
    apiClient: {
      register: vi.fn(),
      login: vi.fn(),
      getMe: vi.fn(),
      listUpcomingEvents: vi.fn(),
      listAllAdminEvents: vi.fn(),
      searchEvents: vi.fn(),
      createEvent: vi.fn(),
      updateEvent: vi.fn(),
      deleteEvent: vi.fn(),
      addSeats: vi.fn(),
      bookTickets: vi.fn(),
      getMyBookings: vi.fn(),
      cancelBooking: vi.fn()
    }
  };
});

const futureIso = new Date(Date.now() + 86400_000 * 5).toISOString();

const adminUser: User = {
  id: 'u-admin',
  name: 'Maya Patel',
  email: 'admin@eventhub.local',
  role: 'admin',
  createdAt: futureIso
};

const eventOne: EventItem = {
  id: 'evt-1',
  eventCode: 'CON-01',
  name: 'Neon Horizon Concert',
  venue: 'Starlight Dome',
  category: 'concert',
  region: 'outside_india',
  dateTime: futureIso,
  ticketPrice: 80,
  seatsAvailable: 50,
  totalSeats: 100,
  description: 'Immersive electronic showcase.',
  createdAt: futureIso,
  updatedAt: futureIso
};

const bookingOne: BookingItem = {
  id: 'bk-1',
  bookingReference: 'BK-PASS01',
  userId: 'u-admin',
  eventId: 'evt-1',
  eventCode: 'CON-01',
  eventName: 'Neon Horizon Concert',
  eventVenue: 'Starlight Dome',
  eventCategory: 'concert',
  eventDateTime: futureIso,
  tickets: 2,
  unitPrice: 80,
  totalPrice: 160,
  bookedAt: futureIso,
  status: 'confirmed',
  cancelledAt: null,
  canCancel: true
};

describe('Integration: Full App Flows', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('logs in as admin, opens event details, views ticket pass, and navigates tabs', async () => {
    const user = userEvent.setup();

    vi.mocked(apiClient.login).mockResolvedValue({ token: 'jwt-token', user: adminUser });
    vi.mocked(apiClient.getMe).mockResolvedValue({ user: adminUser });
    vi.mocked(apiClient.listUpcomingEvents).mockResolvedValue({ events: [eventOne] });
    vi.mocked(apiClient.listAllAdminEvents).mockResolvedValue({ events: [eventOne] });
    vi.mocked(apiClient.getMyBookings).mockResolvedValue({ bookings: [bookingOne] });
    vi.mocked(apiClient.searchEvents).mockResolvedValue({ events: [eventOne] });

    render(<App />);

    // Trigger demo admin login
    await user.click(screen.getByRole('button', { name: /demo admin/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /admin console/i })).toBeInTheDocument();
    });

    // Open Advanced Filters drawer & search
    await user.click(screen.getByRole('button', { name: /filters/i }));
    await user.type(screen.getByLabelText(/venue/i), 'Starlight');
    expect(apiClient.searchEvents).toHaveBeenCalled();

    // Open Event Details modal
    await user.click(screen.getByRole('button', { name: /^details$/i }));
    expect(await screen.findByRole('button', { name: /close event details/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close event details/i }));

    // Navigate to My Bookings and open E-Ticket Pass modal
    await user.click(screen.getByRole('button', { name: /my bookings/i }));
    await user.click(await screen.findByRole('button', { name: /view e-ticket/i }));
    expect(await screen.findByText(/digital event pass/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /done/i }));

    // Navigate to Admin Console
    await user.click(screen.getByRole('button', { name: /admin console/i }));
    expect(await screen.findByText(/event inventory management table/i)).toBeInTheDocument();

    // Toggle theme and sign out
    await user.click(screen.getByRole('button', { name: /switch to (light|dark) theme/i }));
    await user.click(screen.getByRole('button', { name: /sign out/i }));
    expect(await screen.findByRole('button', { name: /^sign in$/i })).toBeInTheDocument();
  });
});
