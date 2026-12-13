import { Clock, MapPin, Sparkles, Ticket } from 'lucide-react';
import type { EventItem } from '../types';
import {
  formatCurrency,
  formatEventDate,
  formatEventTime,
  formatRelativeCountdown,
  getCategoryTheme,
  getMonthDayBadge
} from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  onDetails: (event: EventItem) => void;
}

export function EventCard({ event, onBook, onDetails }: EventCardProps) {
  const theme = getCategoryTheme(event.category);
  const dateBadge = getMonthDayBadge(event.dateTime);
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = isPast || isSoldOut;

  const capacityRatio =
    event.totalSeats > 0 ? Math.min(100, Math.round((event.seatsAvailable / event.totalSeats) * 100)) : 0;
  const isSellingFast = !isDisabled && (event.seatsAvailable <= 15 || capacityRatio <= 20);

  const bookLabel = isPast
    ? `${event.name} has already started`
    : isSoldOut
      ? `${event.name} is sold out`
      : `Book tickets for ${event.name}`;

  const bookText = isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets';

  return (
    <article className="surface-card group flex flex-col overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/40 hover:shadow-xl hover:shadow-indigo-950/20">
      {/* Category visual header */}
      <div className={`relative h-32 bg-gradient-to-br ${theme.gradient} p-4 text-white overflow-hidden`}>
        <div
          aria-hidden="true"
          className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-white/10 blur-xl"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-2 right-4 h-16 w-16 rounded-2xl border border-white/15 rotate-12"
        />

        <div className="relative flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-black/30 backdrop-blur-md px-2.5 py-1 text-xs font-semibold tracking-wide uppercase">
              {theme.label}
            </span>
            <span className="font-mono-code rounded-lg bg-white/15 backdrop-blur-md px-2 py-1 text-[11px] font-medium">
              {event.eventCode}
            </span>
          </div>

          <div className="flex flex-col items-center rounded-xl bg-black/35 backdrop-blur-md px-2.5 py-1.5 text-center leading-none">
            <span className="text-[10px] font-bold tracking-wider text-white/80">
              {dateBadge.month}
            </span>
            <span className="text-base font-bold mt-0.5">{dateBadge.day}</span>
          </div>
        </div>

        <div className="relative mt-4 flex items-center gap-2">
          {isSellingFast && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-2.5 py-0.5 text-[11px] font-bold text-slate-950 shadow-sm">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Selling Fast
            </span>
          )}
          {!isPast && !isSellingFast && !isSoldOut && (
            <span className="inline-flex items-center rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-medium text-white/90">
              {formatRelativeCountdown(event.dateTime)}
            </span>
          )}
          <span className="inline-flex items-center rounded-full bg-black/30 px-2.5 py-0.5 text-[11px] font-semibold text-white/95">
            {event.region === 'india' ? 'In India' : 'Outside India'}
          </span>
          {isSoldOut && !isPast && (
            <span className="inline-flex items-center rounded-full bg-rose-500/95 px-2.5 py-0.5 text-[11px] font-bold text-white">
              Sold Out
            </span>
          )}
          {isPast && (
            <span className="inline-flex items-center rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-200">
              Already Started
            </span>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
        <div className="space-y-2.5">
          <h3 className="text-lg font-bold leading-snug line-clamp-2 group-hover:text-indigo-400 transition-colors">
            {event.name}
          </h3>

          <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            <p className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-400" aria-hidden="true" />
              <span className="truncate">{event.venue}</span>
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0 text-indigo-400" aria-hidden="true" />
              <span>
                {formatEventDate(event.dateTime)} · {formatEventTime(event.dateTime)}
              </span>
            </p>
          </div>
        </div>

        {/* Availability Meter */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)] font-medium">Seat Availability</span>
            <span
              className={`font-semibold ${
                isSoldOut
                  ? 'text-rose-400'
                  : isSellingFast
                    ? 'text-amber-400'
                    : 'text-emerald-400'
              }`}
            >
              {isSoldOut ? '0 remaining' : `${event.seatsAvailable} / ${event.totalSeats} left`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isSoldOut
                  ? 'bg-rose-500'
                  : isSellingFast
                    ? 'bg-amber-400'
                    : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.max(isSoldOut ? 100 : 4, capacityRatio)}%` }}
            />
          </div>
        </div>

        {/* Footer Actions */}
        <footer className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              Ticket Price
            </span>
            <span className="text-lg font-bold tracking-tight">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onDetails(event)}
              className="rounded-xl px-3 py-2.5 text-xs font-semibold surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Details
            </button>
            <button
              type="button"
              disabled={isDisabled}
              aria-label={bookLabel}
              onClick={() => onBook(event)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all ${
                isDisabled
                  ? 'surface-elevated text-[var(--text-secondary)] opacity-60 cursor-not-allowed'
                  : 'bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-white shadow-md shadow-indigo-500/20 cursor-pointer'
              }`}
            >
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{bookText}</span>
            </button>
          </div>
        </footer>
      </div>
    </article>
  );
}
