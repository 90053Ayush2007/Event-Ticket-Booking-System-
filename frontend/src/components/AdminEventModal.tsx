import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { CreateEventPayload, EventItem, EventRegion } from '../types';
import { toLocalDateTimeInputValue } from '../utils/formatters';

interface AdminEventModalProps {
  open: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSubmit: (payload: CreateEventPayload, eventId?: string) => Promise<void>;
}

const INDIA_HINT_REGEX =
  /\b(india|mumbai|delhi|new delhi|bengaluru|bangalore|hyderabad|chennai|pune|kolkata|ahmedabad|jaipur|kochi|goa|chandigarh|lucknow|noida|gurugram)\b/i;

export function AdminEventModal({
  open,
  editingEvent,
  onClose,
  onSubmit
}: AdminEventModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('concert');
  const [region, setRegion] = useState<EventRegion>('india');
  const [regionTouched, setRegionTouched] = useState(false);
  const [dateTimeLocal, setDateTimeLocal] = useState('');
  const [ticketPrice, setTicketPrice] = useState('50');
  const [seatsAvailable, setSeatsAvailable] = useState('100');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingEvent) {
      setEventCode(editingEvent.eventCode);
      setName(editingEvent.name);
      setVenue(editingEvent.venue);
      setCategory(editingEvent.category);
      setRegion(editingEvent.region);
      setRegionTouched(true);
      setDateTimeLocal(toLocalDateTimeInputValue(editingEvent.dateTime));
      setTicketPrice(String(editingEvent.ticketPrice));
      setSeatsAvailable(String(editingEvent.seatsAvailable));
      setDescription(editingEvent.description);
    } else {
      const defaultFuture = new Date(Date.now() + 86400_000 * 7);
      defaultFuture.setHours(19, 0, 0, 0);
      setEventCode('');
      setName('');
      setVenue('');
      setCategory('concert');
      setRegion('india');
      setRegionTouched(false);
      setDateTimeLocal(toLocalDateTimeInputValue(defaultFuture.toISOString()));
      setTicketPrice('49.99');
      setSeatsAvailable('100');
      setDescription('');
    }
    setError(null);
  }, [editingEvent, open]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedDate = new Date(dateTimeLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Please enter a valid event date and time.');
      return;
    }

    const price = Number(ticketPrice);
    const seats = Number(seatsAvailable);

    if (!Number.isFinite(price) || price < 0) {
      setError('Ticket price must be a non-negative number.');
      return;
    }
    if (!Number.isInteger(seats) || seats < 0) {
      setError('Available seats must be a non-negative whole number.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(
        {
          eventCode: eventCode.trim(),
          name: name.trim(),
          venue: venue.trim(),
          category: category.trim().toLowerCase(),
          region,
          dateTime: parsedDate.toISOString(),
          ticketPrice: price,
          seatsAvailable: seats,
          description: description.trim()
        },
        editingEvent?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="admin-event-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <h1 id="admin-event-modal-title" className="text-xl font-bold">
            {editingEvent ? `Edit Event · ${editingEvent.eventCode}` : 'Create New Event'}
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event form"
            className="rounded-xl p-2 surface-elevated text-[var(--text-secondary)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="admin-evt-code" className="block text-xs font-semibold mb-1">
              Event Code <span aria-hidden="true">*</span>
            </label>
            <input
              id="admin-evt-code"
              name="eventCode"
              type="text"
              required
              value={eventCode}
              onChange={(e) => setEventCode(e.target.value)}
              placeholder="e.g. CON-2026-99"
              className="surface-input font-mono-code w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor="admin-evt-category" className="block text-xs font-semibold mb-1">
              Category <span aria-hidden="true">*</span>
            </label>
            <select
              id="admin-evt-category"
              name="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
              <option value="workshop">Workshop</option>
              <option value="festival">Festival</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="admin-evt-name" className="block text-xs font-semibold mb-1">
            Event Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="admin-evt-name"
            name="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Electric Horizon Tour"
            className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="admin-evt-venue" className="block text-xs font-semibold mb-1">
              Venue <span aria-hidden="true">*</span>
            </label>
            <input
              id="admin-evt-venue"
              name="venue"
              type="text"
              required
              value={venue}
              onChange={(e) => {
                const nextVenue = e.target.value;
                setVenue(nextVenue);
                if (!regionTouched && nextVenue.trim().length > 0) {
                  setRegion(INDIA_HINT_REGEX.test(nextVenue) ? 'india' : 'outside_india');
                }
              }}
              placeholder="e.g. Jio World Garden, Mumbai, India"
              className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor="admin-evt-region" className="block text-xs font-semibold mb-1">
              Location Region <span aria-hidden="true">*</span>
            </label>
            <select
              id="admin-evt-region"
              name="region"
              value={region}
              onChange={(e) => {
                setRegion(e.target.value as EventRegion);
                setRegionTouched(true);
              }}
              className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
            >
              <option value="india">In India</option>
              <option value="outside_india">Outside India</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label htmlFor="admin-evt-price" className="block text-xs font-semibold mb-1">
              Price ($) <span aria-hidden="true">*</span>
            </label>
            <input
              id="admin-evt-price"
              name="ticketPrice"
              type="number"
              min="0"
              step="0.01"
              required
              value={ticketPrice}
              onChange={(e) => setTicketPrice(e.target.value)}
              className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
            />
          </div>

          <div className="sm:col-span-1">
            <label htmlFor="admin-evt-seats" className="block text-xs font-semibold mb-1">
              Seats Available <span aria-hidden="true">*</span>
            </label>
            <input
              id="admin-evt-seats"
              name="seatsAvailable"
              type="number"
              min="0"
              step="1"
              required
              value={seatsAvailable}
              onChange={(e) => setSeatsAvailable(e.target.value)}
              className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm min-h-[44px]"
            />
          </div>

          <div className="sm:col-span-1">
            <label htmlFor="admin-evt-dt" className="block text-xs font-semibold mb-1">
              Date & Time <span aria-hidden="true">*</span>
            </label>
            <input
              id="admin-evt-dt"
              name="dateTime"
              type="datetime-local"
              required
              value={dateTimeLocal}
              onChange={(e) => setDateTimeLocal(e.target.value)}
              className="surface-input w-full rounded-xl px-3 py-2.5 text-xs min-h-[44px]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="admin-evt-desc" className="block text-xs font-semibold mb-1">
            Description
          </label>
          <textarea
            id="admin-evt-desc"
            name="description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share lineup, seating details, or highlights..."
            className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2 text-sm text-rose-400">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold surface-elevated cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Saving...' : editingEvent ? 'Save Event Changes' : 'Publish Event'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
