import { useCallback, useEffect, useState } from 'react';
import { apiClient, ApiError } from './api/client';
import { BookingModal } from './components/BookingModal';
import { EventDetailsModal } from './components/EventDetailsModal';
import { Navbar, type ActiveTab } from './components/Navbar';
import { ToastRegion, type ToastMessage } from './components/ToastRegion';
import { AdminConsolePage } from './pages/AdminConsolePage';
import { AuthPage } from './pages/AuthPage';
import { EventsDashboard } from './pages/EventsDashboard';
import { MyBookingsPage } from './pages/MyBookingsPage';
import type {
  BookingItem,
  CreateEventPayload,
  EventItem,
  EventSearchParams,
  User
} from './types';

const TOKEN_STORAGE_KEY = 'eventhub_jwt';

export function App() {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [user, setUser] = useState<User | null>(null);
  const [restoringSession, setRestoringSession] = useState(Boolean(token));

  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [upcomingEvents, setUpcomingEvents] = useState<EventItem[]>([]);
  const [adminEvents, setAdminEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);

  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const [detailsEvent, setDetailsEvent] = useState<EventItem | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-1), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const persistToken = useCallback((nextToken: string | null) => {
    setToken(nextToken);
    try {
      if (nextToken) localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      else localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const handleLogout = useCallback(() => {
    persistToken(null);
    setUser(null);
    setUpcomingEvents([]);
    setAdminEvents([]);
    setBookings([]);
    setToasts([]);
    setActiveTab('events');
  }, [persistToken]);

  const loadUpcoming = useCallback(
    async (authToken: string, filters?: EventSearchParams) => {
      setEventsLoading(true);
      try {
        const res = filters
          ? await apiClient.searchEvents(authToken, filters)
          : await apiClient.listUpcomingEvents(authToken);
        setUpcomingEvents(res.events);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          handleLogout();
        } else {
          pushToast('error', err instanceof Error ? err.message : 'Failed to load events');
        }
      } finally {
        setEventsLoading(false);
      }
    },
    [handleLogout, pushToast]
  );

  const loadBookings = useCallback(
    async (authToken: string) => {
      setBookingsLoading(true);
      try {
        const res = await apiClient.getMyBookings(authToken);
        setBookings(res.bookings);
      } catch (err) {
        pushToast('error', err instanceof Error ? err.message : 'Failed to load bookings');
      } finally {
        setBookingsLoading(false);
      }
    },
    [pushToast]
  );

  const loadAdminEvents = useCallback(
    async (authToken: string) => {
      setAdminLoading(true);
      try {
        const res = await apiClient.listAllAdminEvents(authToken);
        setAdminEvents(res.events);
      } catch (err) {
        pushToast('error', err instanceof Error ? err.message : 'Failed to load admin events');
      } finally {
        setAdminLoading(false);
      }
    },
    [pushToast]
  );

  useEffect(() => {
    if (!token) {
      setRestoringSession(false);
      return;
    }

    let cancelled = false;
    apiClient
      .getMe(token)
      .then((res) => {
        if (cancelled) return;
        setUser(res.user);
        loadUpcoming(token);
        loadBookings(token);
        if (res.user.role === 'admin') {
          loadAdminEvents(token);
        }
      })
      .catch(() => {
        if (!cancelled) handleLogout();
      })
      .finally(() => {
        if (!cancelled) setRestoringSession(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, handleLogout, loadUpcoming, loadBookings, loadAdminEvents]);

  useEffect(() => {
    const labels: Record<ActiveTab, string> = {
      events: 'Discover Events | EventHub',
      bookings: 'My Bookings | EventHub',
      admin: 'Admin Console | EventHub'
    };
    document.title = user ? labels[activeTab] : 'Sign In | EventHub';
  }, [activeTab, user]);

  const handleLogin = async (payload: { email: string; password: string }) => {
    const res = await apiClient.login(payload);
    persistToken(res.token);
    setUser(res.user);
    pushToast('success', `Welcome back, ${res.user.name}!`);
  };

  const handleRegister = async (payload: { name: string; email: string; password: string }) => {
    const res = await apiClient.register(payload);
    persistToken(res.token);
    setUser(res.user);
    pushToast('success', `Account created! Welcome, ${res.user.name}.`);
  };

  const handleConfirmBook = async (eventId: string, tickets: number) => {
    if (!token) throw new Error('Not authenticated');
    const res = await apiClient.bookTickets(token, eventId, tickets);
    setUpcomingEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    setAdminEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    setBookings((prev) => [res.booking, ...prev]);
    pushToast('success', `Confirmed ${tickets} ticket${tickets > 1 ? 's' : ''} (${res.booking.bookingReference})`);
    return { booking: res.booking };
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!token) return;
    const res = await apiClient.cancelBooking(token, bookingId);
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? res.booking : b)));
    if (res.event) {
      const updatedEvt = res.event;
      setUpcomingEvents((prev) => prev.map((e) => (e.id === updatedEvt.id ? updatedEvt : e)));
      setAdminEvents((prev) => prev.map((e) => (e.id === updatedEvt.id ? updatedEvt : e)));
    }
    pushToast('success', 'Booking cancelled and seats returned to inventory.');
  };

  const handleCreateEvent = async (payload: CreateEventPayload) => {
    if (!token) return;
    await apiClient.createEvent(token, payload);
    await Promise.all([loadUpcoming(token), loadAdminEvents(token)]);
    pushToast('success', `Published "${payload.name}"`);
  };

  const handleUpdateEvent = async (id: string, payload: CreateEventPayload) => {
    if (!token) return;
    await apiClient.updateEvent(token, id, payload);
    await Promise.all([loadUpcoming(token), loadAdminEvents(token)]);
    pushToast('success', `Updated "${payload.name}"`);
  };

  const handleDeleteEvent = async (id: string) => {
    if (!token) return;
    await apiClient.deleteEvent(token, id);
    await Promise.all([loadUpcoming(token), loadAdminEvents(token)]);
    pushToast('success', 'Event deleted successfully.');
  };

  const handleAddSeats = async (id: string, seats: number) => {
    if (!token) return;
    const res = await apiClient.addSeats(token, id, seats);
    setUpcomingEvents((prev) => prev.map((e) => (e.id === id ? res.event : e)));
    setAdminEvents((prev) => prev.map((e) => (e.id === id ? res.event : e)));
    pushToast('success', `Added ${seats} seats to "${res.event.name}"`);
  };

  if (restoringSession) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <div className="surface-card rounded-2xl px-6 py-4 text-sm font-medium">
          Restoring your session...
        </div>
      </div>
    );
  }

  if (!user || !token) {
    return (
      <>
        <AuthPage onLogin={handleLogin} onRegister={handleRegister} />
        <ToastRegion
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;

  return (
    <div className="min-h-dvh flex flex-col">
      <Navbar
        user={user}
        activeTab={activeTab}
        confirmedBookingsCount={confirmedCount}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'bookings') loadBookings(token);
          if (tab === 'admin' && user.role === 'admin') loadAdminEvents(token);
        }}
        onLogout={handleLogout}
      />

      <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'events' && (
          <EventsDashboard
            events={upcomingEvents}
            loading={eventsLoading}
            onSearch={(filters) => loadUpcoming(token, filters)}
            onResetFilters={() => loadUpcoming(token)}
            onBookClick={(evt) => setBookingEvent(evt)}
            onDetailsClick={(evt) => setDetailsEvent(evt)}
          />
        )}

        {activeTab === 'bookings' && (
          <MyBookingsPage
            bookings={bookings}
            loading={bookingsLoading}
            onCancelBooking={handleCancelBooking}
            onExploreEvents={() => setActiveTab('events')}
          />
        )}

        {activeTab === 'admin' && user.role === 'admin' && (
          <AdminConsolePage
            events={adminEvents}
            loading={adminLoading}
            onCreateEvent={handleCreateEvent}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
            onAddSeats={handleAddSeats}
          />
        )}
      </main>

      <footer className="border-t border-[var(--border-subtle)] py-6 text-center text-xs text-[var(--text-secondary)]">
        EventHub · Event Ticket Booking System · Built with Strict TDD & Clean Architecture
      </footer>

      <BookingModal
        event={bookingEvent}
        onClose={() => setBookingEvent(null)}
        onConfirmBook={handleConfirmBook}
        onGoToBookings={() => setActiveTab('bookings')}
      />

      <EventDetailsModal
        event={detailsEvent}
        onClose={() => setDetailsEvent(null)}
        onBook={(evt) => setBookingEvent(evt)}
      />

      <ToastRegion
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export default App;
