import type { User } from 'firebase/auth';
import type { ViewRoute } from '../types/rental';
import { formatDisplayDate } from '../utils/format';

interface HeaderProps {
  activeView: ViewRoute;
  onNavigate: (view: ViewRoute) => void;
  displayDateIso: string;
  activeCount: number;
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Header({
  activeView,
  onNavigate,
  displayDateIso,
  activeCount,
  user,
  authReady,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  return (
    <header className="bg-surface border-b-2 border-surface-border px-4 sm:px-9 py-4 flex flex-wrap items-center justify-between gap-4 shrink-0 z-20">
      <div className="flex items-center gap-4 min-w-0">
        <div className="w-11 h-11 bg-accent text-white grid place-items-center rounded-[4px] accent-icon-glow shrink-0">
          <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
            construction
          </span>
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-[1.2rem] sm:text-[1.45rem] font-extrabold tracking-[-0.02em] uppercase text-ink leading-[1.1] truncate">
            Volt &amp; Hammer — Rental Counter
          </h1>
          <p className="font-mono text-[0.72rem] text-ink-muted tracking-[0.04em] truncate">
            Hardware &amp; Electricals Equipment Ledger • Fast Hourly Entry
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3.5">
        <nav
          aria-label="Primary"
          className="bg-surface-subtle border border-surface-border p-[3px] rounded-[6px] flex gap-1"
        >
          <button
            type="button"
            onClick={() => onNavigate('counter')}
            aria-current={activeView === 'counter' ? 'page' : undefined}
            className={`font-mono text-[0.72rem] font-semibold px-3.5 py-1.5 rounded-[4px] uppercase tracking-[0.05em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeView === 'counter'
                ? 'bg-accent text-white'
                : 'text-ink-muted hover:text-ink bg-transparent'
            }`}
          >
            Rental Counter
          </button>
          <button
            type="button"
            onClick={() => onNavigate('customers')}
            aria-current={activeView === 'customers' ? 'page' : undefined}
            className={`font-mono text-[0.72rem] font-semibold px-3.5 py-1.5 rounded-[4px] uppercase tracking-[0.05em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeView === 'customers'
                ? 'bg-accent text-white'
                : 'text-ink-muted hover:text-ink bg-transparent'
            }`}
          >
            Customers &amp; History
          </button>
        </nav>

        <div className="flex items-center gap-2 bg-surface-subtle border border-surface-border px-3.5 py-1.5 rounded-[4px] font-mono text-[0.75rem] text-ink whitespace-nowrap shrink-0">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            calendar_today
          </span>
          <span className="tabular-nums">{formatDisplayDate(displayDateIso)}</span>
        </div>

        <div className="flex items-center gap-2 bg-surface-subtle border border-surface-border px-3.5 py-1.5 rounded-[4px] font-mono text-[0.75rem] text-ink whitespace-nowrap shrink-0">
          <span className="text-[0.65rem] uppercase">Out Now</span>
          <span
            role="status"
            className="bg-accent-glow text-accent px-[7px] py-[2px] rounded-[3px] font-bold border border-accent/40 tabular-nums leading-tight"
          >
            {activeCount}
          </span>
        </div>

        {authReady && (
          user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${user.email ?? 'User'}`}
              className="flex items-center gap-1.5 bg-surface-subtle border border-surface-border text-ink font-mono text-[0.75rem] font-semibold uppercase px-3.5 py-[7px] rounded-[4px] hover:border-accent hover:text-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                logout
              </span>
              <span>{user.displayName ? user.displayName.split(' ')[0] : 'Sign Out'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="flex items-center gap-1.5 bg-surface-subtle border border-surface-border text-ink font-mono text-[0.75rem] font-semibold uppercase px-3.5 py-[7px] rounded-[4px] hover:border-accent hover:text-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                login
              </span>
              <span>Sign In</span>
            </button>
          )
        )}
      </div>
    </header>
  );
}
