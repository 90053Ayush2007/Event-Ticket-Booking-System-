import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Minus, Plus, Ticket, X } from 'lucide-react';
import type { BookingItem, EventItem } from '../types';
import { formatCurrency, formatDateTimeFull } from '../utils/formatters';
import { buildPassMatrix } from '../utils/qrGenerator';

interface BookingModalProps {
  event: EventItem | null;
  onClose: () => void;
  onConfirmBook: (eventId: string, tickets: number) => Promise<{ booking: BookingItem }>;
  onGoToBookings: () => void;
}

export function BookingModal({
  event,
  onClose,
  onConfirmBook,
  onGoToBookings
}: BookingModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  useEffect(() => {
    setTickets(1);
    setError(null);
    setConfirmedBooking(null);

    const el = dialogRef.current;
    if (!el) return;
    if (event && !el.open) {
      el.showModal();
    } else if (!event && el.open) {
      el.close();
    }
  }, [event]);

  if (!event) return null;

  const maxSelectable = Math.max(1, event.seatsAvailable);
  const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
  const qrMatrix = confirmedBooking ? buildPassMatrix(confirmedBooking.bookingReference) : [];

  const handleConfirm = async () => {
    if (!Number.isInteger(tickets) || tickets < 1 || tickets > event.seatsAvailable) {
      setError(`Please select between 1 and ${event.seatsAvailable} tickets.`);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const result = await onConfirmBook(event.id, tickets);
      setConfirmedBooking(result.booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="booking-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-mono-code inline-block rounded-md bg-indigo-500/15 px-2 py-0.5 text-xs font-semibold text-indigo-400">
              {event.eventCode}
            </span>
            <h1 id="booking-modal-title" className="mt-1.5 text-xl font-bold">
              {confirmedBooking ? 'Booking Confirmed!' : `Book Tickets · ${event.name}`}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {event.venue} · {formatDateTimeFull(event.dateTime)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-xl p-2 surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {confirmedBooking ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold text-emerald-300">
                  {confirmedBooking.tickets} ticket{confirmedBooking.tickets > 1 ? 's' : ''} reserved!
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Reference:{' '}
                  <strong className="font-mono-code text-[var(--text-primary)]">
                    {confirmedBooking.bookingReference}
                  </strong>
                </p>
              </div>
            </div>

            <div className="surface-elevated rounded-2xl p-4 flex items-center justify-between gap-4">
              <div className="space-y-1 text-sm">
                <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                  Total Paid
                </p>
                <p className="text-2xl font-bold">{formatCurrency(confirmedBooking.totalPrice)}</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Status: <span className="font-semibold text-emerald-400">Confirmed</span>
                </p>
              </div>

              <svg
                role="img"
                aria-label={`QR pass for booking ${confirmedBooking.bookingReference}`}
                viewBox="0 0 15 15"
                className="h-20 w-20 rounded-xl bg-white p-1.5"
              >
                {qrMatrix.map((row, r) =>
                  row.map((filled, c) =>
                    filled ? (
                      <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" />
                    ) : null
                  )
                )}
              </svg>
            </div>

            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold surface-elevated cursor-pointer"
              >
                Continue Browsing
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToBookings();
                }}
                className="rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                View My Bookings
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="surface-elevated rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--text-secondary)]">Ticket Price</span>
                <span className="font-semibold">{formatCurrency(event.ticketPrice)}</span>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <label htmlFor="booking-ticket-count" className="text-sm font-semibold block">
                    Number of Tickets
                  </label>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {event.seatsAvailable} seats available
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease tickets"
                    disabled={tickets <= 1}
                    onClick={() => setTickets((t) => Math.max(1, t - 1))}
                    className="flex h-10 w-10 items-center justify-center rounded-xl surface-card hover:border-indigo-500/50 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <input
                    id="booking-ticket-count"
                    type="number"
                    min={1}
                    max={maxSelectable}
                    value={tickets}
                    onChange={(e) => {
                      const val = Number.parseInt(e.target.value, 10);
                      if (!Number.isNaN(val)) {
                        setTickets(Math.max(1, Math.min(maxSelectable, val)));
                      }
                    }}
                    className="surface-input h-10 w-16 rounded-xl text-center text-sm font-bold"
                  />

                  <button
                    type="button"
                    aria-label="Increase tickets"
                    disabled={tickets >= maxSelectable}
                    onClick={() => setTickets((t) => Math.min(maxSelectable, t + 1))}
                    className="flex h-10 w-10 items-center justify-center rounded-xl surface-card hover:border-indigo-500/50 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Quick quantity presets */}
              <div className="flex flex-wrap gap-2">
                {[1, 2, 4, 6]
                  .filter((qty) => qty <= event.seatsAvailable)
                  .map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => setTickets(qty)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                        tickets === qty
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'surface-card text-[var(--text-secondary)]'
                      }`}
                    >
                      {qty} {qty === 1 ? 'Ticket' : 'Tickets'}
                    </button>
                  ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-indigo-500/25 bg-indigo-500/10 px-4 py-3.5">
              <div>
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  Total ({tickets} × {formatCurrency(event.ticketPrice)})
                </p>
                <p className="text-2xl font-bold text-indigo-400">{formatCurrency(totalPrice)}</p>
              </div>
              <Ticket className="h-6 w-6 text-indigo-400" aria-hidden="true" />
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2.5 text-sm text-rose-400">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold surface-elevated cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting || event.seatsAvailable <= 0}
                onClick={handleConfirm}
                className="rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Reserving...' : 'Confirm Booking'}
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
