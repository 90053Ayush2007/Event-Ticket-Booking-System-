import { useEffect, useRef } from 'react';
import { Printer, X } from 'lucide-react';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTimeFull } from '../utils/formatters';
import { buildPassMatrix } from '../utils/qrGenerator';

interface TicketPassModalProps {
  booking: BookingItem | null;
  onClose: () => void;
}

export function TicketPassModal({ booking, onClose }: TicketPassModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (booking && !el.open) el.showModal();
    else if (!booking && el.open) el.close();
  }, [booking]);

  if (!booking) return null;

  const matrix = buildPassMatrix(`${booking.bookingReference}:${booking.id}`);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ticket-pass-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-mono-code text-xs font-bold uppercase tracking-widest text-indigo-400">
              Digital Event Pass
            </span>
            <h1 id="ticket-pass-title" className="text-xl font-bold mt-1">
              {booking.eventName}
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close e-ticket pass"
            className="rounded-xl p-2 surface-elevated text-[var(--text-secondary)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="surface-elevated rounded-2xl p-5 space-y-4 border border-dashed border-[var(--border-strong)]">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1 text-sm">
              <p className="text-xs text-[var(--text-secondary)]">Venue</p>
              <p className="font-semibold">{booking.eventVenue}</p>
              <p className="text-xs text-[var(--text-secondary)] pt-1">Event Date & Time</p>
              <p className="font-semibold">{formatDateTimeFull(booking.eventDateTime)}</p>
            </div>

            <svg
              role="img"
              aria-label={`Pass matrix for ${booking.bookingReference}`}
              viewBox="0 0 15 15"
              className="h-24 w-24 shrink-0 rounded-xl bg-white p-2 shadow-inner"
            >
              {matrix.map((row, r) =>
                row.map((filled, c) =>
                  filled ? (
                    <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" />
                  ) : null
                )
              )}
            </svg>
          </div>

          <div className="grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-4 text-sm">
            <div>
              <span className="block text-[11px] text-[var(--text-secondary)] uppercase">
                Reference
              </span>
              <span className="font-mono-code font-bold">{booking.bookingReference}</span>
            </div>
            <div>
              <span className="block text-[11px] text-[var(--text-secondary)] uppercase">
                Quantity
              </span>
              <span className="font-bold">
                {booking.tickets} {booking.tickets === 1 ? 'Seat' : 'Seats'}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-[var(--text-secondary)] uppercase">
                Total Paid
              </span>
              <span className="font-bold text-indigo-400">
                {formatCurrency(booking.totalPrice)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold surface-elevated cursor-pointer"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print Pass</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}
