import { useState } from 'react';
import { Pencil, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { AdminEventModal } from '../components/AdminEventModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { CreateEventPayload, EventItem } from '../types';
import { formatCurrency, formatDateTimeFull } from '../utils/formatters';

interface AdminConsolePageProps {
  events: EventItem[];
  loading: boolean;
  onCreateEvent: (payload: CreateEventPayload) => Promise<void>;
  onUpdateEvent: (id: string, payload: CreateEventPayload) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onAddSeats: (id: string, seats: number) => Promise<void>;
}

export function AdminConsolePage({
  events,
  loading,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats
}: AdminConsolePageProps) {
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const nowMs = Date.now();
  const upcomingCount = events.filter((e) => new Date(e.dateTime).getTime() > nowMs).length;
  const soldOutCount = events.filter((e) => e.seatsAvailable === 0).length;
  const totalOpenSeats = events.reduce((acc, e) => acc + e.seatsAvailable, 0);

  const handleSaveEvent = async (payload: CreateEventPayload, eventId?: string) => {
    if (eventId) {
      await onUpdateEvent(eventId, payload);
    } else {
      await onCreateEvent(payload);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await onDeleteEvent(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Admin Console</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Create new events, update event metadata, release extra seats, or remove events.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setEventModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Event</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="surface-card rounded-2xl p-4">
          <span className="text-xs text-[var(--text-secondary)]">Total Events</span>
          <p className="mt-1 font-display text-2xl font-bold">{events.length}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <span className="text-xs text-[var(--text-secondary)]">Upcoming</span>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-400">{upcomingCount}</p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <span className="text-xs text-[var(--text-secondary)]">Available Seats</span>
          <p className="mt-1 font-display text-2xl font-bold text-indigo-400">
            {totalOpenSeats.toLocaleString()}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-4">
          <span className="text-xs text-[var(--text-secondary)]">Sold Out Events</span>
          <p className="mt-1 font-display text-2xl font-bold text-amber-400">{soldOutCount}</p>
        </div>
      </div>

      {/* Events Inventory Table */}
      <div className="surface-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="visually-hidden">Event inventory management table</caption>
            <thead className="surface-elevated border-b border-[var(--border-subtle)] text-xs uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th scope="col" className="px-4 py-3.5">Event</th>
                <th scope="col" className="px-4 py-3.5">Category</th>
                <th scope="col" className="px-4 py-3.5">Date & Time</th>
                <th scope="col" className="px-4 py-3.5">Price</th>
                <th scope="col" className="px-4 py-3.5">Seats</th>
                <th scope="col" className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {loading && events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--text-secondary)]">
                    Loading event inventory...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[var(--text-secondary)]">
                    No events found. Click &ldquo;Create Event&rdquo; to publish your first event.
                  </td>
                </tr>
              ) : (
                events.map((evt) => {
                  const isPast = new Date(evt.dateTime).getTime() <= nowMs;
                  return (
                    <tr key={evt.id} className="hover:bg-[var(--surface-elevated)]/40 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-code rounded bg-indigo-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-400">
                              {evt.eventCode}
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                evt.region === 'india'
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : 'bg-sky-500/15 text-sky-400'
                              }`}
                            >
                              {evt.region === 'india' ? 'India' : 'Outside India'}
                            </span>
                            {isPast && (
                              <span className="rounded bg-slate-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                                Past
                              </span>
                            )}
                          </div>
                          <p className="font-semibold">{evt.name}</p>
                          <p className="text-xs text-[var(--text-secondary)]">{evt.venue}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 capitalize">{evt.category}</td>
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                        {formatDateTimeFull(evt.dateTime)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold">{formatCurrency(evt.ticketPrice)}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`font-semibold ${
                            evt.seatsAvailable === 0 ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {evt.seatsAvailable}
                        </span>
                        <span className="text-xs text-[var(--text-secondary)]">
                          {' '}
                          / {evt.totalSeats}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            aria-label={`Add seats for ${evt.name}`}
                            onClick={() => setSeatsTarget(evt)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold surface-elevated hover:border-emerald-500/50 text-emerald-400 cursor-pointer"
                          >
                            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Seats</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Edit ${evt.name}`}
                            onClick={() => {
                              setEditingEvent(evt);
                              setEventModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold surface-elevated hover:border-indigo-500/50 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${evt.name}`}
                            onClick={() => setDeleteTarget(evt)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold surface-elevated hover:border-rose-500/50 text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AdminEventModal
        open={eventModalOpen}
        editingEvent={editingEvent}
        onClose={() => {
          setEventModalOpen(false);
          setEditingEvent(null);
        }}
        onSubmit={handleSaveEvent}
      />

      <AddSeatsModal
        event={seatsTarget}
        onClose={() => setSeatsTarget(null)}
        onAddSeats={onAddSeats}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this event?"
        description={
          deleteTarget
            ? `Deleting "${deleteTarget.name}" (${deleteTarget.eventCode}) removes it from upcoming listings. Any existing historical user bookings remain safely recorded.`
            : ''
        }
        confirmLabel="Confirm Delete"
        cancelLabel="Cancel"
        busy={deleteBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
