import { useState } from 'react';
import { Calendar, CheckCircle2, MapPin, QrCode, Ticket, XCircle } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TicketPassModal } from '../components/TicketPassModal';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTimeFull } from '../utils/formatters';

interface MyBookingsPageProps {
  bookings: BookingItem[];
  loading: boolean;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onExploreEvents: () => void;
}

export function MyBookingsPage({
  bookings,
  loading,
  onCancelBooking,
  onExploreEvents
}: MyBookingsPageProps) {
  const [filter, setFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');
  const [passBooking, setPassBooking] = useState<BookingItem | null>(null);
  const [cancellingBooking, setCancellingBooking] = useState<BookingItem | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);

  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const cancelledBookings = bookings.filter((b) => b.status === 'cancelled');
  const totalTicketsConfirmed = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const totalSpentConfirmed = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);

  const filtered = bookings.filter((b) => (filter === 'all' ? true : b.status === filter));

  const handleConfirmCancel = async () => {
    if (!cancellingBooking) return;
    setCancelBusy(true);
    try {
      await onCancelBooking(cancellingBooking.id);
      setCancellingBooking(null);
    } finally {
      setCancelBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">My Bookings</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Manage confirmed passes, view QR tickets, or cancel before showtime.
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-2xl p-1 surface-elevated">
          {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize cursor-pointer ${
                filter === tab
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="surface-card rounded-2xl p-4">
          <span className="text-xs text-[var(--text-secondary)]">Confirmed Bookings</span>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-400">
            {confirmedBookings.length}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <span className="text-xs text-[var(--text-secondary)]">Active Tickets</span>
          <p className="mt-1 font-display text-2xl font-bold">{totalTicketsConfirmed}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <span className="text-xs text-[var(--text-secondary)]">Active Spend</span>
          <p className="mt-1 font-display text-2xl font-bold text-indigo-400">
            {formatCurrency(totalSpentConfirmed)}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <span className="text-xs text-[var(--text-secondary)]">Cancelled</span>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--text-secondary)]">
            {cancelledBookings.length}
          </p>
        </div>
      </div>

      {loading && bookings.length === 0 ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="surface-card h-32 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-card rounded-3xl p-12 text-center space-y-4">
          <Ticket className="mx-auto h-10 w-10 text-indigo-400" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold">No bookings yet</h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Explore upcoming concerts, conferences, sports, and theatre events to reserve your
            seats.
          </p>
          <button
            type="button"
            onClick={onExploreEvents}
            className="rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            Browse Upcoming Events
          </button>
        </div>
      ) : (
        <ul className="space-y-4">
          {filtered.map((booking) => {
            const isConfirmed = booking.status === 'confirmed';
            return (
              <li
                key={booking.id}
                className="surface-card rounded-2xl p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        isConfirmed
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {isConfirmed ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {isConfirmed ? 'Confirmed' : 'Cancelled'}
                    </span>

                    <span className="font-mono-code rounded-md surface-elevated px-2 py-0.5 text-xs font-semibold">
                      {booking.bookingReference}
                    </span>

                    <span className="font-mono-code text-xs text-[var(--text-secondary)]">
                      {booking.eventCode}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold">{booking.eventName}</h3>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                      {booking.eventVenue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                      Event: {formatDateTimeFull(booking.eventDateTime)}
                    </span>
                    <span>Booked: {formatDateTimeFull(booking.bookedAt)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4 md:border-t-0 md:pt-0">
                  <div className="md:text-right">
                    <p className="text-xs text-[var(--text-secondary)]">
                      {booking.tickets} × {formatCurrency(booking.unitPrice)}
                    </p>
                    <p className="text-xl font-bold">{formatCurrency(booking.totalPrice)}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {isConfirmed && (
                      <button
                        type="button"
                        onClick={() => setPassBooking(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold surface-elevated hover:border-indigo-500/50 cursor-pointer"
                      >
                        <QrCode className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                        <span>View E-Ticket</span>
                      </button>
                    )}

                    {booking.canCancel && (
                      <button
                        type="button"
                        onClick={() => setCancellingBooking(booking)}
                        className="rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 px-3.5 py-2.5 text-xs font-semibold text-rose-400 transition-colors cursor-pointer"
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <TicketPassModal booking={passBooking} onClose={() => setPassBooking(null)} />

      <ConfirmDialog
        open={Boolean(cancellingBooking)}
        title="Cancel this booking?"
        description={
          cancellingBooking
            ? `Cancelling ${cancellingBooking.bookingReference} will return ${cancellingBooking.tickets} ticket${
                cancellingBooking.tickets > 1 ? 's' : ''
              } for "${cancellingBooking.eventName}" back to available seats. This action cannot be undone.`
            : ''
        }
        confirmLabel="Yes, Cancel Tickets"
        cancelLabel="Keep Booking"
        busy={cancelBusy}
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancellingBooking(null)}
      />
    </div>
  );
}
