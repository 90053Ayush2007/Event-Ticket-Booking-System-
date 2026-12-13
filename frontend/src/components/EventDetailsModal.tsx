import { useEffect, useRef } from 'react';
import { Calendar, MapPin, Ticket, Users, X } from 'lucide-react';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTimeFull, getCategoryTheme } from '../utils/formatters';

interface EventDetailsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onBook: (event: EventItem) => void;
}

export function EventDetailsModal({ event, onClose, onBook }: EventDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (event && !el.open) el.showModal();
    else if (!event && el.open) el.close();
  }, [event]);

  if (!event) return null;

  const theme = getCategoryTheme(event.category);
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = isPast || isSoldOut;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="event-details-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className={`bg-gradient-to-br ${theme.gradient} p-6 text-white`}>
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-black/30 px-2.5 py-0.5 text-xs font-bold uppercase">
                {theme.label}
              </span>
              <span className="font-mono-code rounded-md bg-white/15 px-2 py-0.5 text-xs">
                {event.eventCode}
              </span>
              <span className="rounded-md bg-black/25 px-2.5 py-0.5 text-xs font-semibold">
                {event.region === 'india' ? 'In India' : 'Outside India'}
              </span>
            </div>
            <h1 id="event-details-title" className="text-2xl font-bold leading-tight">
              {event.name}
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="rounded-xl bg-black/25 p-2 text-white hover:bg-black/40 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="p-6 space-y-5">
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {event.description || 'Join us for this curated live event experience.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="surface-elevated rounded-xl p-3.5 space-y-1">
            <span className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <MapPin className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              Venue
            </span>
            <p className="font-semibold">{event.venue}</p>
          </div>

          <div className="surface-elevated rounded-xl p-3.5 space-y-1">
            <span className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <Calendar className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              Date & Time
            </span>
            <p className="font-semibold">{formatDateTimeFull(event.dateTime)}</p>
          </div>

          <div className="surface-elevated rounded-xl p-3.5 space-y-1">
            <span className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <Users className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              Seats Left
            </span>
            <p className="font-semibold">
              {event.seatsAvailable} / {event.totalSeats} available
            </p>
          </div>

          <div className="surface-elevated rounded-xl p-3.5 space-y-1">
            <span className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <Ticket className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              Price per Ticket
            </span>
            <p className="text-lg font-bold text-indigo-400">
              {formatCurrency(event.ticketPrice)}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold surface-elevated cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            disabled={isDisabled}
            onClick={() => {
              onClose();
              onBook(event);
            }}
            className="rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
