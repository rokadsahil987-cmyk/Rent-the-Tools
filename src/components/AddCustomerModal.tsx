import { useEffect, useState } from 'react';
import { LIMITS } from '../types/rental';

interface AddCustomerModalProps {
  open: boolean;
  saving?: boolean;
  onClose: () => void;
  onSave: (data: { name: string; phone: string; note: string }) => void;
}

export function AddCustomerModal({
  open,
  saving = false,
  onClose,
  onSave,
}: AddCustomerModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setName('');
      setPhone('');
      setNote('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().slice(0, LIMITS.CUSTOMER_NAME_MAX);
    const cleanPhone = phone.trim().slice(0, LIMITS.CUSTOMER_PHONE_MAX);
    const cleanNote = (note.trim() || 'Shop Customer').slice(0, LIMITS.CUSTOMER_NOTE_MAX);
    if (!cleanName) return;
    onSave({ name: cleanName, phone: cleanPhone, note: cleanNote });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-customer-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-accent/60 rounded-[8px] max-w-md w-full p-6 flex flex-col gap-4 panel-shadow"
      >
        <div className="flex items-center justify-between border-b border-surface-border pb-3">
          <h3
            id="add-customer-modal-title"
            className="font-display text-[1.15rem] font-bold text-ink uppercase tracking-[-0.01em]"
          >
            Add Customer Account
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add customer dialog"
            className="inline-flex items-center justify-center w-9 h-9 bg-surface-subtle text-ink-muted border border-surface-border rounded-[4px] hover:border-accent hover:text-accent transition-colors cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.05em]">
            Customer / Contractor Name
          </span>
          <input
            type="text"
            required
            maxLength={LIMITS.CUSTOMER_NAME_MAX}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Metro Electricals"
            className="h-[40px] px-3 bg-bg border border-surface-border text-ink rounded-[4px] font-body text-[0.84rem] placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.05em]">
            Phone Number
          </span>
          <input
            type="tel"
            required
            maxLength={LIMITS.CUSTOMER_PHONE_MAX}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 98450-33445"
            className="h-[40px] px-3 bg-bg border border-surface-border text-ink rounded-[4px] font-mono text-[0.82rem] tabular-nums placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.05em]">
            Account Note (Optional)
          </span>
          <input
            type="text"
            maxLength={LIMITS.CUSTOMER_NOTE_MAX}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Regular electrical contractor"
            className="h-[40px] px-3 bg-bg border border-surface-border text-ink rounded-[4px] font-body text-[0.84rem] placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
          />
        </label>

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
            disabled={saving || !name.trim()}
            className="px-5 h-[38px] bg-accent hover:bg-accent-hover text-white rounded-[4px] font-mono text-[0.75rem] font-bold uppercase tracking-[0.05em] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Customer'}
          </button>
        </div>
      </form>
    </div>
  );
}
