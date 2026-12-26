import { useEffect, useState } from 'react';
import type { Rental } from '../types/rental';
import { formatCurrency, formatDisplayTime } from '../utils/format';

interface ReturnBillModalProps {
  rental: Rental | null;
  saving?: boolean;
  onClose: () => void;
  onConfirm: (rentalId: string, hours: number, totalAmount: number) => void;
}

export function ReturnBillModal({
  rental,
  saving = false,
  onClose,
  onConfirm,
}: ReturnBillModalProps) {
  const [hoursStr, setHoursStr] = useState('1.0');

  useEffect(() => {
    if (rental) {
      setHoursStr(String(rental.hours));
    }
  }, [rental]);

  useEffect(() => {
    if (!rental) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rental, onClose]);

  if (!rental) return null;

  const parsedHours = parseFloat(hoursStr);
  const validHours = Number.isFinite(parsedHours) && parsedHours > 0 ? Math.min(1000, parsedHours) : 0;
  const totalDue = Math.round(rental.ratePerHour * validHours * 100) / 100;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validHours <= 0) return;
    onConfirm(rental.id, validHours, totalDue);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="return-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-accent/60 rounded-[8px] max-w-md w-full p-6 flex flex-col gap-4 panel-shadow"
      >
        <div className="flex items-start justify-between gap-4 border-b border-surface-border pb-3">
          <div>
            <h3
              id="return-modal-title"
              className="font-display text-[1.15rem] font-bold text-ink uppercase tracking-[-0.01em]"
            >
              Return &amp; Bill Tool
            </h3>
            <p className="font-body text-[0.88rem] text-ink font-semibold mt-0.5">
              {rental.toolName}
            </p>
            <p className="font-mono text-[0.72rem] text-ink-muted mt-0.5">
              {rental.customerName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close return dialog"
            className="inline-flex items-center justify-center w-9 h-9 bg-surface-subtle text-ink-muted border border-surface-border rounded-[4px] hover:border-accent hover:text-accent transition-colors cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 bg-surface-subtle p-4 rounded-[6px] border border-surface-border">
          <div>
            <span className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.05em]">
              Entry Time
            </span>
            <p className="font-mono text-[0.95rem] text-ink tabular-nums font-semibold mt-1">
              {formatDisplayTime(rental.entryTime)}
            </p>
          </div>
          <div>
            <span className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.05em]">
              Rate / Hour
            </span>
            <p className="font-mono text-[0.95rem] text-ink tabular-nums font-semibold mt-1">
              {formatCurrency(rental.ratePerHour)} / hr
            </p>
          </div>
          <div>
            <label
              htmlFor="modal-hours"
              className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.05em]"
            >
              Hours Billed
            </label>
            <input
              id="modal-hours"
              type="number"
              step="0.5"
              min="0.5"
              max="1000"
              required
              value={hoursStr}
              onChange={(e) => setHoursStr(e.target.value)}
              className="mt-1.5 w-28 h-[38px] px-2.5 bg-bg border border-surface-border text-ink rounded-[4px] font-mono text-[0.88rem] font-semibold tabular-nums focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <span className="font-mono text-[0.65rem] text-accent uppercase tracking-[0.05em]">
              Total Due
            </span>
            <p className="font-display text-[1.6rem] font-extrabold text-accent tabular-nums mt-0.5 leading-tight">
              {formatCurrency(totalDue)}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-[38px] bg-transparent text-ink border border-surface-border rounded-[4px] font-mono text-[0.75rem] font-semibold uppercase tracking-[0.04em] hover:border-ink-muted transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || validHours <= 0}
            className="px-5 h-[38px] bg-accent hover:bg-accent-hover text-white rounded-[4px] font-mono text-[0.75rem] font-bold uppercase tracking-[0.05em] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : 'Mark Returned'}
          </button>
        </div>
      </form>
    </div>
  );
}
