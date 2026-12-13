import { CalendarDays, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import type { User } from '../types';
import { ThemeToggle } from './ThemeToggle';

export type ActiveTab = 'events' | 'bookings' | 'admin';

interface NavbarProps {
  user: User;
  activeTab: ActiveTab;
  confirmedBookingsCount: number;
  onSelectTab: (tab: ActiveTab) => void;
  onLogout: () => void;
}

export function Navbar({
  user,
  activeTab,
  confirmedBookingsCount,
  onSelectTab,
  onLogout
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface-card)]/90 backdrop-blur-xl">
      <a
        href="#main-content"
        className="visually-hidden fixed top-2 left-2 z-50 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg"
      >
        Skip to content
      </a>

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform">
              <Ticket className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-lg font-bold tracking-tight leading-none">
                EventHub
              </span>
              <span className="block text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                Live Ticketing Studio
              </span>
            </span>
          </button>
        </div>

        <nav aria-label="Primary" className="flex items-center gap-1.5 rounded-2xl p-1 surface-elevated">
          <button
            type="button"
            onClick={() => onSelectTab('events')}
            aria-current={activeTab === 'events' ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'events'
                ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            <span>Discover</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('bookings')}
            aria-current={activeTab === 'bookings' ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'bookings'
                ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Ticket className="h-4 w-4" aria-hidden="true" />
            <span>My Bookings</span>
            {confirmedBookingsCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  activeTab === 'bookings'
                    ? 'bg-white/20 text-white'
                    : 'bg-indigo-500/20 text-indigo-400'
                }`}
              >
                {confirmedBookingsCount}
              </span>
            )}
          </button>

          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onSelectTab('admin')}
              aria-current={activeTab === 'admin' ? 'page' : undefined}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Admin Console</span>
            </button>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />

          <div className="hidden sm:flex items-center gap-2.5 rounded-xl px-3 py-1.5 surface-elevated">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/20 text-xs font-bold text-indigo-400">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="leading-tight">
              <p className="text-xs font-semibold">{user.name}</p>
              <p className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                {user.role}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold surface-elevated text-[var(--text-secondary)] hover:text-rose-400 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
