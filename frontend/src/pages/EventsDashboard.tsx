import { useState } from 'react';
import { Calendar, Flame, MapPin, Sparkles, Ticket } from 'lucide-react';
import { EventCard } from '../components/EventCard';
import { EventFilters } from '../components/EventFilters';
import type { EventItem, EventSearchParams } from '../types';
import { formatCurrency, formatDateTimeFull, formatRelativeCountdown } from '../utils/formatters';

interface EventsDashboardProps {
  events: EventItem[];
  loading: boolean;
  onSearch: (filters: EventSearchParams) => void;
  onResetFilters: () => void;
  onBookClick: (event: EventItem) => void;
  onDetailsClick: (event: EventItem) => void;
}

export function EventsDashboard({
  events,
  loading,
  onSearch,
  onResetFilters,
  onBookClick,
  onDetailsClick
}: EventsDashboardProps) {
  const [filters, setFilters] = useState<EventSearchParams>({ sort: 'date_asc' });

  const handleSearchChange = (nextFilters: EventSearchParams) => {
    setFilters(nextFilters);
    onSearch(nextFilters);
  };

  const handleReset = () => {
    const clean: EventSearchParams = { sort: 'date_asc' };
    setFilters(clean);
    onResetFilters();
  };

  const spotlightEvent =
    events.find((e) => e.seatsAvailable > 0 && new Date(e.dateTime).getTime() > Date.now()) ??
    null;

  return (
    <div className="space-y-8">
      {/* Spotlight Hero */}
      {spotlightEvent && (
        <section
          aria-label="Featured upcoming event"
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950 via-slate-900 to-violet-950 p-6 sm:p-8 text-white border border-indigo-500/30 shadow-2xl"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl"
          />
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
                <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>Next Spotlight · {formatRelativeCountdown(spotlightEvent.dateTime)}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {spotlightEvent.name}
              </h1>
              <p className="text-sm text-slate-300 line-clamp-2">
                {spotlightEvent.description || 'Reserve your seats before capacity fills up.'}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-200 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                  {spotlightEvent.venue}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                  {formatDateTimeFull(spotlightEvent.dateTime)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white/10 backdrop-blur-md p-4 border border-white/15">
              <div>
                <span className="block text-[11px] uppercase tracking-wider text-indigo-200">
                  From
                </span>
                <span className="text-2xl font-bold">
                  {formatCurrency(spotlightEvent.ticketPrice)}
                </span>
                <span className="block text-xs text-emerald-300 font-medium">
                  {spotlightEvent.seatsAvailable} seats left
                </span>
              </div>
              <button
                type="button"
                onClick={() => onBookClick(spotlightEvent)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-950 shadow-lg hover:bg-indigo-50 transition-colors cursor-pointer"
              >
                <Ticket className="h-4 w-4" aria-hidden="true" />
                <span>Quick Book</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <EventFilters filters={filters} onSearch={handleSearchChange} onReset={handleReset} />

      {/* Results Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-5 w-5 text-indigo-400" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold">Upcoming Events</h2>
        </div>
        <p aria-live="polite" className="text-sm font-medium text-[var(--text-secondary)]">
          {loading
            ? 'Loading events...'
            : `Showing ${events.length} upcoming event${events.length === 1 ? '' : 's'}`}
        </p>
      </div>

      {/* Events Grid or Empty State */}
      {loading && events.length === 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="surface-card h-80 animate-pulse rounded-2xl p-5" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="surface-card rounded-3xl p-12 text-center space-y-4">
          <p className="font-display text-xl font-bold">No matching upcoming events found</p>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Try clearing your price bounds, expanding the date window, or switching categories.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            Show All Upcoming Events
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((evt) => (
            <EventCard
              key={evt.id}
              event={evt}
              onBook={onBookClick}
              onDetails={onDetailsClick}
            />
          ))}
        </div>
      )}
    </div>
  );
}
