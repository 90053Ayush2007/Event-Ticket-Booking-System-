import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PlusCircle, X } from 'lucide-react';
import type { EventItem } from '../types';

interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onAddSeats: (eventId: string, seats: number) => Promise<void>;
}

export function AddSeatsModal({ event, onClose, onAddSeats }: AddSeatsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [seats, setSeats] = useState(25);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSeats(25);
    setError(null);
    const el = dialogRef.current;
    if (!el) return;
    if (event && !el.open) el.showModal();
    else if (!event && el.open) el.close();
  }, [event]);

  if (!event) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Seats to add must be a whole number of at least 1.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onAddSeats(event.id, seats);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add seats');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="add-seats-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-mono-code text-xs text-indigo-400 font-semibold">
              {event.eventCode}
            </span>
            <h1 id="add-seats-title" className="text-xl font-bold mt-1">
              Add Seats · {event.name}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Current availability: {event.seatsAvailable} / {event.totalSeats} seats
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add seats modal"
            className="rounded-xl p-2 surface-elevated text-[var(--text-secondary)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3">
          <label htmlFor="seats-to-add-input" className="block text-sm font-semibold">
            Seats to Release
          </label>
          <input
            id="seats-to-add-input"
            name="seats"
            type="number"
            min="1"
            step="1"
            required
            value={seats}
            onChange={(e) => {
              const parsed = Number.parseInt(e.target.value, 10);
              setSeats(Number.isNaN(parsed) ? 0 : parsed);
            }}
            className="surface-input w-full rounded-xl px-4 py-2.5 text-base font-bold min-h-[48px]"
          />

          <div className="flex flex-wrap gap-2">
            {[10, 25, 50, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSeats(preset)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  seats === preset
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'surface-elevated text-[var(--text-secondary)]'
                }`}
              >
                +{preset} seats
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2 text-sm text-rose-400">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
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
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Updating...' : 'Apply Seat Top-Up'}</span>
          </button>
        </div>
      </form>
    </dialog>
  );
}
