import { useState, type FormEvent } from 'react';
import { Filter, Globe2, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import type { EventSearchParams } from '../types';

interface EventFiltersProps {
  filters: EventSearchParams;
  onSearch: (nextFilters: EventSearchParams) => void;
  onReset: () => void;
}

const CATEGORIES = [
  { id: 'all', label: 'All Categories' },
  { id: 'concert', label: 'Concert' },
  { id: 'conference', label: 'Conference' },
  { id: 'sports', label: 'Sports' },
  { id: 'theatre', label: 'Theatre' }
];

const REGIONS = [
  { id: 'all', label: 'All Regions' },
  { id: 'india', label: 'In India' },
  { id: 'outside_india', label: 'Outside India' }
] as const;

export function EventFilters({ filters, onSearch, onReset }: EventFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const updateAndSearch = (patch: Partial<EventSearchParams>) => {
    onSearch({ ...filters, ...patch });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(filters);
  };

  const hasActiveFilters = Boolean(
    filters.q ||
      filters.venue ||
      (filters.category && filters.category !== 'all') ||
      (filters.region && filters.region !== 'all') ||
      filters.startDate ||
      filters.endDate ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.availableOnly ||
      (filters.sort && filters.sort !== 'date_asc')
  );

  return (
    <div role="search" aria-label="Search and filter upcoming events" className="surface-card rounded-2xl p-4 sm:p-5 space-y-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex-1">
            <label htmlFor="event-search-q" className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Search Events
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)]"
                aria-hidden="true"
              />
              <input
                id="event-search-q"
                name="q"
                type="search"
                value={filters.q ?? ''}
                onChange={(e) => updateAndSearch({ q: e.target.value })}
                placeholder="Search by event name, venue, or code..."
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="surface-input w-full rounded-xl pl-10 pr-4 py-2.5 text-sm min-h-[44px]"
              />
            </div>
          </div>

          <div className="w-full md:w-52">
            <label htmlFor="event-sort" className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Sort Order
            </label>
            <select
              id="event-sort"
              name="sort"
              value={filters.sort ?? 'date_asc'}
              onChange={(e) =>
                updateAndSearch({ sort: e.target.value as EventSearchParams['sort'] })
              }
              className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
            >
              <option value="date_asc">Soonest First</option>
              <option value="date_desc">Latest Date</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="seats_desc">Most Seats Available</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={showAdvanced}
              aria-controls="advanced-filters-panel"
              onClick={() => setShowAdvanced((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold min-h-[44px] transition-colors cursor-pointer ${
                showAdvanced
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'surface-elevated text-[var(--text-primary)]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Filters</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onReset}
                aria-label="Reset all filters"
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold surface-elevated text-[var(--text-secondary)] hover:text-rose-400 min-h-[44px] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Category & Location Region Quick-Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] mr-1">
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              Category:
            </span>
            {CATEGORIES.map((cat) => {
              const active = (filters.category ?? 'all') === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    updateAndSearch({ category: cat.id === 'all' ? undefined : cat.id })
                  }
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                      : 'surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] mr-1">
              <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
              Location:
            </span>
            {REGIONS.map((reg) => {
              const active = (filters.region ?? 'all') === reg.id;
              return (
                <button
                  key={reg.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    updateAndSearch({ region: reg.id === 'all' ? undefined : reg.id })
                  }
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {reg.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Expandable Advanced Filters */}
        {showAdvanced && (
          <div
            id="advanced-filters-panel"
            className="grid grid-cols-1 gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div>
              <label htmlFor="filter-venue" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Venue
              </label>
              <input
                id="filter-venue"
                name="venue"
                type="text"
                value={filters.venue ?? ''}
                onChange={(e) => updateAndSearch({ venue: e.target.value })}
                placeholder="e.g. Austin, Arena"
                className="surface-input w-full rounded-xl px-3 py-2 text-sm min-h-[42px]"
              />
            </div>

            <div>
              <label htmlFor="filter-min-price" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Min Price ($)
              </label>
              <input
                id="filter-min-price"
                name="minPrice"
                type="number"
                min="0"
                step="0.01"
                value={filters.minPrice ?? ''}
                onChange={(e) => updateAndSearch({ minPrice: e.target.value })}
                placeholder="0"
                className="surface-input w-full rounded-xl px-3 py-2 text-sm min-h-[42px]"
              />
            </div>

            <div>
              <label htmlFor="filter-max-price" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Max Price ($)
              </label>
              <input
                id="filter-max-price"
                name="maxPrice"
                type="number"
                min="0"
                step="0.01"
                value={filters.maxPrice ?? ''}
                onChange={(e) => updateAndSearch({ maxPrice: e.target.value })}
                placeholder="500"
                className="surface-input w-full rounded-xl px-3 py-2 text-sm min-h-[42px]"
              />
            </div>

            <div>
              <label htmlFor="filter-start-date" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                From Date
              </label>
              <input
                id="filter-start-date"
                name="startDate"
                type="date"
                value={filters.startDate ?? ''}
                onChange={(e) => updateAndSearch({ startDate: e.target.value })}
                className="surface-input w-full rounded-xl px-3 py-2 text-sm min-h-[42px]"
              />
            </div>

            <div>
              <label htmlFor="filter-end-date" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                To Date
              </label>
              <input
                id="filter-end-date"
                name="endDate"
                type="date"
                value={filters.endDate ?? ''}
                onChange={(e) => updateAndSearch({ endDate: e.target.value })}
                className="surface-input w-full rounded-xl px-3 py-2 text-sm min-h-[42px]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-5 flex items-center gap-2.5 pt-1">
              <input
                id="filter-available-only"
                name="availableOnly"
                type="checkbox"
                checked={Boolean(filters.availableOnly)}
                onChange={(e) => updateAndSearch({ availableOnly: e.target.checked })}
                className="h-4 w-4 rounded accent-indigo-500 cursor-pointer"
              />
              <label htmlFor="filter-available-only" className="text-sm font-medium cursor-pointer">
                Hide sold-out events (available seats only)
              </label>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
