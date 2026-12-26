import { useEffect, useMemo, useState } from 'react';
import type { Customer, Rental } from '../types/rental';
import { formatCurrency, formatDisplayDate, formatDisplayTime, formatRateShort } from '../utils/format';

interface CustomerDirectoryViewProps {
  customers: Customer[];
  rentals: Rental[];
  loading?: boolean;
  onOpenAddCustomer: () => void;
  onStartRentalForCustomer: (customerName: string) => void;
  onOpenReturn: (rental: Rental) => void;
  showSeedButton?: boolean;
  seeding?: boolean;
  onSeedSample?: () => void;
}

interface CustomerStats {
  activeTools: number;
  totalRentals: number;
  totalBilled: number;
  history: Rental[];
}

export function CustomerDirectoryView({
  customers,
  rentals,
  loading = false,
  onOpenAddCustomer,
  onStartRentalForCustomer,
  onOpenReturn,
  showSeedButton = false,
  seeding = false,
  onSeedSample,
}: CustomerDirectoryViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active'>('all');
  const [selectedId, setSelectedId] = useState<string>('');

  const statsByCustomer = useMemo(() => {
    const map = new Map<string, CustomerStats>();
    for (const c of customers) {
      map.set(c.id, { activeTools: 0, totalRentals: 0, totalBilled: 0, history: [] });
    }
    for (const r of rentals) {
      const target = r.customerId
        ? map.get(r.customerId)
        : customers.find((c) => c.name.toLowerCase() === r.customerName.toLowerCase())
          ? map.get(
              customers.find((c) => c.name.toLowerCase() === r.customerName.toLowerCase())!.id,
            )
          : undefined;
      if (target) {
        target.history.push(r);
        target.totalRentals += 1;
        if (r.status === 'returned') {
          target.totalBilled += r.totalAmount;
        } else {
          target.activeTools += 1;
        }
      }
    }
    for (const stats of map.values()) {
      stats.history.sort((a, b) => {
        const keyA = `${a.date} ${a.entryTime}`;
        const keyB = `${b.date} ${b.entryTime}`;
        return keyB.localeCompare(keyA);
      });
    }
    return map;
  }, [customers, rentals]);

  const activeCustomersCount = useMemo(
    () =>
      customers.filter((c) => (statsByCustomer.get(c.id)?.activeTools ?? 0) > 0).length,
    [customers, statsByCustomer],
  );

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const stats = statsByCustomer.get(c.id);
      const matchesFilter = filter === 'all' || (stats?.activeTools ?? 0) > 0;
      const matchesSearch =
        !q || c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [customers, statsByCustomer, filter, search]);

  useEffect(() => {
    if (!selectedId && customers.length > 0) {
      setSelectedId(customers[0].id);
    } else if (selectedId && !customers.some((c) => c.id === selectedId)) {
      setSelectedId(customers[0]?.id ?? '');
    }
  }, [customers, selectedId]);

  const selectedCustomer =
    customers.find((c) => c.id === selectedId) ?? filteredCustomers[0] ?? customers[0] ?? null;
  const selectedStats: CustomerStats = selectedCustomer
    ? (statsByCustomer.get(selectedCustomer.id) ?? {
        activeTools: 0,
        totalRentals: 0,
        totalBilled: 0,
        history: [],
      })
    : { activeTools: 0, totalRentals: 0, totalBilled: 0, history: [] };

  return (
    <main className="flex-1 min-h-0 px-4 sm:px-9 py-6 flex flex-col gap-5 lg:overflow-hidden max-w-[1600px] mx-auto w-full">
      {/* Top Search & Action Bar */}
      <section
        aria-labelledby="directory-heading"
        className="bg-surface border border-surface-border rounded-[8px] px-5 py-4 flex flex-wrap items-center justify-between gap-4 panel-shadow shrink-0"
      >
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2
              id="directory-heading"
              className="font-display text-[1.15rem] font-bold uppercase tracking-[-0.01em] text-ink"
            >
              Customer Directory &amp; Rental History
            </h2>
            <span className="font-mono text-[0.65rem] text-accent bg-accent-glow border border-accent px-2 py-[2px] rounded-full uppercase">
              Trade &amp; Walk-In Accounts
            </span>
          </div>
          <p className="font-body italic text-[0.76rem] text-ink-muted">
            Select any contractor or walk-in customer to inspect past tool rentals, hourly rates, and active checkouts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-[280px]">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[16px] text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            >
              search
            </span>
            <input
              id="customer-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or phone..."
              aria-label="Search customers by name or phone"
              className="w-full h-[38px] bg-bg border border-surface-border text-ink text-[0.78rem] py-[7px] pr-2.5 pl-[34px] rounded-[4px] font-body placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onOpenAddCustomer}
            className="inline-flex items-center justify-center gap-1.5 px-4 h-[38px] bg-accent hover:bg-accent-hover text-white rounded-[4px] font-mono text-[0.75rem] font-bold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              person_add
            </span>
            <span>Add Customer</span>
          </button>
        </div>
      </section>

      {/* Split Directory & History Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch lg:overflow-hidden">
        {/* Left Column: Customer List (5 cols) */}
        <section
          aria-label="Customers List"
          className="lg:col-span-5 bg-surface border border-surface-border rounded-[8px] px-5 py-4 flex flex-col gap-3.5 panel-shadow lg:overflow-hidden min-h-0"
        >
          <div className="flex items-center justify-between gap-2 border-b border-surface-border pb-2.5 shrink-0">
            <h3 className="font-display text-[1.05rem] font-bold text-ink uppercase">
              Accounts
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`font-mono text-[0.7rem] px-3 py-1 rounded-full cursor-pointer border transition-colors whitespace-nowrap shrink-0 ${
                  filter === 'all'
                    ? 'bg-ink text-bg font-semibold border-ink'
                    : 'bg-transparent border-surface-border text-ink-muted hover:text-ink'
                }`}
              >
                All ({customers.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('active')}
                className={`font-mono text-[0.7rem] px-3 py-1 rounded-full cursor-pointer border transition-colors whitespace-nowrap shrink-0 ${
                  filter === 'active'
                    ? 'bg-ink text-bg font-semibold border-ink'
                    : 'bg-transparent border-surface-border text-ink-muted hover:text-ink'
                }`}
              >
                Tools Out ({activeCustomersCount})
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-[200px] overflow-y-auto dark-scroll flex flex-col gap-2 pr-1">
            {loading ? (
              [1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 bg-surface-subtle rounded-[6px] animate-pulse"
                />
              ))
            ) : filteredCustomers.length === 0 ? (
              <div className="py-10 text-center flex flex-col items-center gap-3">
                <p className="font-body italic text-[0.8rem] text-ink-muted">
                  {customers.length === 0
                    ? 'No customer accounts added yet.'
                    : 'No matching accounts found.'}
                </p>
                {customers.length === 0 && showSeedButton && onSeedSample && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={onSeedSample}
                    className="px-4 py-2 bg-transparent text-ink border border-surface-border rounded-[4px] font-mono text-[0.72rem] uppercase hover:border-accent hover:text-accent transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {seeding ? 'Loading Sample Data...' : 'Load Sample Ledger'}
                  </button>
                )}
              </div>
            ) : (
              filteredCustomers.map((c) => {
                const stats = statsByCustomer.get(c.id) ?? {
                  activeTools: 0,
                  totalRentals: 0,
                  totalBilled: 0,
                  history: [],
                };
                const isSelected = selectedCustomer?.id === c.id;

                return (
                  <div
                    key={c.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedId(c.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(c.id);
                      }
                    }}
                    className={`rounded-[6px] px-3.5 py-3 cursor-pointer transition-colors flex items-center justify-between gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      isSelected
                        ? 'border-[1.5px] border-accent bg-accent-soft'
                        : 'bg-surface-subtle border border-surface-border hover:border-ink-muted/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <h4 className="font-body text-[0.88rem] font-semibold text-ink truncate">
                        {c.name}
                      </h4>
                      <p className="font-mono text-[0.72rem] text-ink-muted tabular-nums mt-0.5">
                        {c.phone || 'No phone'} • {stats.totalRentals}{' '}
                        {stats.totalRentals === 1 ? 'rental' : 'rentals'}
                      </p>
                    </div>
                    {stats.activeTools > 0 ? (
                      <span className="inline-flex items-center px-2 py-[3px] rounded-[4px] bg-badge-warn-bg text-badge-warn border border-badge-warn/20 font-mono text-[0.68rem] font-semibold whitespace-nowrap shrink-0 tabular-nums">
                        {stats.activeTools} Out
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-[3px] rounded-[4px] bg-badge-teal-bg text-badge-teal border border-badge-teal/20 font-mono text-[0.68rem] font-semibold whitespace-nowrap shrink-0">
                        Clear
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right Column: Selected Customer Profile & Rental History Table (7 cols) */}
        <section
          aria-label="Selected Customer History"
          className="lg:col-span-7 bg-surface border border-surface-border rounded-[8px] px-5 py-4 flex flex-col gap-4 panel-shadow lg:overflow-hidden min-h-0"
        >
          {!selectedCustomer ? (
            <div className="flex-1 py-12 text-center flex flex-col items-center justify-center gap-3">
              <span
                className="material-symbols-outlined text-[40px] text-ink-muted"
                aria-hidden="true"
              >
                group
              </span>
              <p className="font-body italic text-[0.82rem] text-ink-muted">
                Add or select a customer account to view their tool rental history.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-border pb-3.5 shrink-0">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-display text-[1.35rem] font-extrabold text-ink uppercase tracking-[-0.02em]">
                      {selectedCustomer.name}
                    </h3>
                    <span
                      className={`inline-flex items-center px-2 py-[3px] rounded-[4px] font-mono text-[0.68rem] font-semibold border ${
                        selectedStats.activeTools > 0
                          ? 'bg-badge-warn-bg text-badge-warn border-badge-warn/20'
                          : 'bg-badge-teal-bg text-badge-teal border-badge-teal/20'
                      }`}
                    >
                      {selectedStats.activeTools > 0
                        ? selectedStats.activeTools === 1
                          ? '1 Tool Out'
                          : `${selectedStats.activeTools} Tools Out`
                        : 'All Returned'}
                    </span>
                  </div>
                  <p className="font-mono text-[0.74rem] text-ink-muted tabular-nums">
                    Phone: {selectedCustomer.phone || 'Not provided'} • {selectedCustomer.note}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onStartRentalForCustomer(selectedCustomer.name)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 h-[38px] bg-transparent text-ink border border-surface-border rounded-[4px] font-mono text-[0.72rem] font-semibold uppercase tracking-[0.04em] hover:border-accent hover:text-accent transition-colors cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    add_circle
                  </span>
                  <span>New Rental</span>
                </button>
              </div>

              {/* Customer Summary Metrics Strip */}
              <div className="grid grid-cols-3 gap-3 shrink-0">
                <div className="bg-surface-subtle border border-surface-border rounded-[6px] p-3.5">
                  <span className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.06em]">
                    Total Rentals
                  </span>
                  <p className="font-display text-[1.45rem] font-extrabold text-ink tabular-nums mt-1 leading-none">
                    {selectedStats.totalRentals}
                  </p>
                </div>
                <div className="bg-surface-subtle border border-surface-border rounded-[6px] p-3.5">
                  <span className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.06em]">
                    Total Billed
                  </span>
                  <p className="font-display text-[1.45rem] font-extrabold text-accent tabular-nums mt-1 leading-none">
                    {formatCurrency(selectedStats.totalBilled)}
                  </p>
                </div>
                <div className="bg-surface-subtle border border-surface-border rounded-[6px] p-3.5">
                  <span className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.06em]">
                    Active Now
                  </span>
                  <p className="font-display text-[1.45rem] font-extrabold text-ink tabular-nums mt-1 leading-none">
                    {selectedStats.activeTools === 1
                      ? '1 Tool'
                      : `${selectedStats.activeTools} Tools`}
                  </p>
                </div>
              </div>

              {/* Rental History Ledger Table */}
              <div className="flex-1 min-h-0 flex flex-col gap-2.5 lg:overflow-hidden">
                <h4 className="font-display text-[1.05rem] font-bold text-ink uppercase shrink-0">
                  Rental History
                </h4>
                <div className="flex-1 min-h-[180px] overflow-auto dark-scroll border border-surface-border rounded-[6px] bg-bg">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr>
                        <th
                          scope="col"
                          className="bg-surface-subtle border-b-2 border-surface-border font-mono text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-ink-muted px-4 py-2.5 sticky top-0 z-10"
                        >
                          Product / Tool
                        </th>
                        <th
                          scope="col"
                          className="bg-surface-subtle border-b-2 border-surface-border font-mono text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-ink-muted px-4 py-2.5 sticky top-0 z-10"
                        >
                          Date
                        </th>
                        <th
                          scope="col"
                          className="bg-surface-subtle border-b-2 border-surface-border font-mono text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-ink-muted px-4 py-2.5 sticky top-0 z-10"
                        >
                          Entry Time
                        </th>
                        <th
                          scope="col"
                          className="bg-surface-subtle border-b-2 border-surface-border font-mono text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-ink-muted px-4 py-2.5 sticky top-0 z-10 text-right"
                        >
                          Rate / Hr
                        </th>
                        <th
                          scope="col"
                          className="bg-surface-subtle border-b-2 border-surface-border font-mono text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-ink-muted px-4 py-2.5 sticky top-0 z-10 text-right"
                        >
                          Total
                        </th>
                        <th
                          scope="col"
                          className="bg-surface-subtle border-b-2 border-surface-border font-mono text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-ink-muted px-4 py-2.5 sticky top-0 z-10"
                        >
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedStats.history.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-8 text-center font-body italic text-[0.8rem] text-ink-muted"
                          >
                            No rentals logged yet for this account.
                          </td>
                        </tr>
                      ) : (
                        selectedStats.history.map((h) => (
                          <tr
                            key={h.id}
                            className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors"
                          >
                            <td className="px-4 py-3 text-[0.8rem] font-semibold font-body text-ink">
                              {h.toolName}
                            </td>
                            <td className="px-4 py-3 font-mono text-[0.75rem] text-ink-muted tabular-nums whitespace-nowrap">
                              {formatDisplayDate(h.date)}
                            </td>
                            <td className="px-4 py-3 font-mono text-[0.75rem] text-ink-muted tabular-nums whitespace-nowrap">
                              {formatDisplayTime(h.entryTime)}
                            </td>
                            <td className="px-4 py-3 font-mono text-[0.75rem] text-ink-muted tabular-nums text-right whitespace-nowrap">
                              {formatRateShort(h.ratePerHour)}
                            </td>
                            <td className="px-4 py-3 font-mono text-[0.8rem] text-ink font-bold tabular-nums text-right whitespace-nowrap">
                              {h.status === 'returned' ? formatCurrency(h.totalAmount) : 'Running'}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              {h.status === 'returned' ? (
                                <span className="inline-flex items-center px-2 py-[3px] rounded-[4px] bg-badge-teal-bg text-badge-teal border border-badge-teal/20 font-mono text-[0.68rem] font-semibold">
                                  Returned
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onOpenReturn(h)}
                                  className={`inline-flex items-center px-2 py-[3px] rounded-[4px] font-mono text-[0.68rem] font-semibold border transition-colors cursor-pointer hover:underline ${
                                    h.status === 'warning'
                                      ? 'bg-badge-warn-bg text-badge-warn border-badge-warn/20'
                                      : 'bg-accent-glow text-accent border-accent/40'
                                  }`}
                                >
                                  Out Now
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
