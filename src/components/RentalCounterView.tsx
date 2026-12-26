import { useEffect, useMemo, useState } from 'react';
import { TOOL_CATALOG } from '../data/catalog';
import { LIMITS, type Customer, type Rental, type ToolCatalogItem } from '../types/rental';
import {
  computeElapsedLabel,
  formatCurrency,
  formatDisplayDate,
  formatDisplayTime,
  formatRateShort,
  getNowHHMM,
} from '../utils/format';

interface RentalCounterViewProps {
  rentals: Rental[];
  customers: Customer[];
  displayDateIso: string;
  referenceDateForElapsed?: string;
  prefilledCustomerName: string;
  onClearPrefilledCustomer: () => void;
  saving?: boolean;
  loading?: boolean;
  showSeedButton?: boolean;
  seeding?: boolean;
  onSeedSample?: () => void;
  onLogRental: (payload: {
    toolId: string;
    toolName: string;
    customerId: string;
    customerName: string;
    date: string;
    entryTime: string;
    ratePerHour: number;
  }) => void;
  onOpenReturn: (rental: Rental) => void;
}

export function RentalCounterView({
  rentals,
  customers,
  displayDateIso,
  referenceDateForElapsed,
  prefilledCustomerName,
  onClearPrefilledCustomer,
  saving = false,
  loading = false,
  showSeedButton = false,
  seeding = false,
  onSeedSample,
  onLogRental,
  onOpenReturn,
}: RentalCounterViewProps) {
  const [selectedToolId, setSelectedToolId] = useState<string>(TOOL_CATALOG[0].id);
  const [toolSearch, setToolSearch] = useState('');
  const [toolName, setToolName] = useState(TOOL_CATALOG[0].fullName);
  const [date, setDate] = useState(displayDateIso);
  const [entryTime, setEntryTime] = useState(referenceDateForElapsed ? '09:45' : getNowHHMM());
  const [rateStr, setRateStr] = useState(TOOL_CATALOG[0].ratePerHour.toFixed(2));
  const [customerInput, setCustomerInput] = useState('');
  const [ledgerFilter, setLedgerFilter] = useState<'active' | 'today'>('active');

  useEffect(() => {
    setDate(displayDateIso);
  }, [displayDateIso]);

  useEffect(() => {
    if (prefilledCustomerName) {
      setCustomerInput(prefilledCustomerName);
      onClearPrefilledCustomer();
    }
  }, [prefilledCustomerName, onClearPrefilledCustomer]);

  const activeCountByTool = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rentals) {
      if (r.status !== 'returned' && r.toolId) {
        map.set(r.toolId, (map.get(r.toolId) ?? 0) + 1);
      }
    }
    return map;
  }, [rentals]);

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    if (!q) return TOOL_CATALOG;
    return TOOL_CATALOG.filter(
      (t) =>
        t.shortName.toLowerCase().includes(q) ||
        t.fullName.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.brandSpec.toLowerCase().includes(q),
    );
  }, [toolSearch]);

  const activeRentals = useMemo(
    () => rentals.filter((r) => r.status !== 'returned'),
    [rentals],
  );

  const todayRentals = useMemo(
    () => rentals.filter((r) => r.date === displayDateIso),
    [rentals, displayDateIso],
  );

  const visibleRentals = useMemo(() => {
    if (ledgerFilter === 'active') return activeRentals;
    return todayRentals.length > 0 ? todayRentals : rentals;
  }, [ledgerFilter, activeRentals, todayRentals, rentals]);

  const handleSelectTile = (tool: ToolCatalogItem) => {
    setSelectedToolId(tool.id);
    setToolName(tool.fullName);
    setRateStr(tool.ratePerHour.toFixed(2));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTool = toolName.trim().slice(0, LIMITS.TOOL_NAME_MAX);
    const parsedRate = parseFloat(rateStr);
    const cleanRate =
      Number.isFinite(parsedRate) && parsedRate >= LIMITS.RATE_MIN
        ? Math.min(LIMITS.RATE_MAX, Math.round(parsedRate * 100) / 100)
        : 5.0;
    const rawCustomer = customerInput.trim().slice(0, LIMITS.CUSTOMER_REF_NAME_MAX);
    const matchedCustomer = customers.find(
      (c) => c.name.toLowerCase() === rawCustomer.toLowerCase(),
    );
    const cleanCustomerName = rawCustomer || 'Walk-in';
    const cleanCustomerId = matchedCustomer ? matchedCustomer.id : '';
    const matchingTool = TOOL_CATALOG.find(
      (t) => t.id === selectedToolId && t.fullName.toLowerCase() === cleanTool.toLowerCase(),
    );

    if (!cleanTool || !LIMITS.DATE_REGEX.test(date) || !LIMITS.TIME_REGEX.test(entryTime)) return;

    onLogRental({
      toolId: matchingTool ? matchingTool.id : '',
      toolName: cleanTool,
      customerId: cleanCustomerId,
      customerName: cleanCustomerName,
      date,
      entryTime,
      ratePerHour: cleanRate,
    });
    setCustomerInput('');
  };

  const todayCountLabel = todayRentals.length > 0 ? todayRentals.length : rentals.length;

  return (
    <main className="flex-1 min-h-0 px-4 sm:px-9 py-6 flex flex-col gap-5 lg:overflow-hidden max-w-[1600px] mx-auto w-full">
      {/* Section 1: Quick Entry */}
      <section
        aria-labelledby="entry-heading"
        className="bg-surface border border-surface-border rounded-[8px] px-5 py-4 flex flex-col gap-3.5 panel-shadow shrink-0"
      >
        <div className="flex flex-wrap justify-between items-center gap-3 border-b border-surface-border pb-2.5">
          <div className="flex items-center gap-3">
            <h2
              id="entry-heading"
              className="font-display text-[1.1rem] font-bold uppercase tracking-[-0.01em] text-ink"
            >
              Quick Rental Entry
            </h2>
            <span className="font-mono text-[0.65rem] text-accent bg-accent-glow border border-accent px-2 py-[2px] rounded-full uppercase">
              1-Tap Tool Fill
            </span>
          </div>

          <div className="relative w-full sm:w-[280px]">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[16px] text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            >
              search
            </span>
            <input
              id="tool-search"
              type="search"
              value={toolSearch}
              onChange={(e) => setToolSearch(e.target.value)}
              placeholder="Filter tools (drill, grinder...)"
              aria-label="Filter tools"
              className="w-full bg-bg border border-surface-border text-ink text-[0.78rem] py-[7px] pr-2.5 pl-[34px] rounded-[4px] font-body placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        {/* 8-Column Horizontal Equipment Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2.5">
          {filteredTools.map((tool) => {
            const isSelected = selectedToolId === tool.id && toolName === tool.fullName;
            const outCount = activeCountByTool.get(tool.id) ?? 0;
            const avail = Math.max(0, tool.stock - outCount);

            return (
              <div
                key={tool.id}
                role="button"
                tabIndex={0}
                onClick={() => handleSelectTile(tool)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectTile(tool);
                  }
                }}
                className={`rounded-[6px] pt-2.5 px-2.5 pb-2 flex flex-col justify-between gap-1.5 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  isSelected
                    ? 'border-[1.5px] border-accent bg-accent-soft'
                    : 'bg-surface-subtle border border-surface-border hover:border-ink-muted/60'
                }`}
              >
                <div>
                  <div className="font-mono text-[0.6rem] text-ink-muted uppercase">
                    {tool.code}
                  </div>
                  <div className="font-body text-[0.78rem] font-semibold leading-[1.2] text-ink mt-0.5">
                    {tool.shortName}
                  </div>
                </div>

                <div className="font-mono text-[0.85rem] font-bold text-accent tabular-nums">
                  {formatRateShort(tool.ratePerHour)}
                </div>

                <div className="border-t border-white/[0.06] pt-[5px] flex justify-between items-center gap-1 text-[0.65rem] text-ink-muted">
                  <span className="truncate tabular-nums">
                    {tool.brandSpec} • {avail} avail
                  </span>
                  {tool.badge === 'FAST' && (
                    <span className="bg-accent text-white text-[0.55rem] font-bold px-1 py-[1px] rounded-[2px] font-mono shrink-0">
                      FAST
                    </span>
                  )}
                  {tool.badge === 'POPULAR' && (
                    <span className="bg-badge-popular text-white text-[0.55rem] font-bold px-1 py-[1px] rounded-[2px] font-mono shrink-0">
                      POPULAR
                    </span>
                  )}
                </div>
              </div>
            );
          })}
          {filteredTools.length === 0 && (
            <div className="col-span-full py-4 text-center font-body italic text-[0.8rem] text-ink-muted">
              No catalog tools match &ldquo;{toolSearch}&rdquo;. You can still type a custom tool name below.
            </div>
          )}
        </div>

        {/* Form Entry Strip */}
        <form
          onSubmit={handleSubmit}
          className="bg-surface-subtle border border-surface-border rounded-[6px] px-3.5 py-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[2.5fr_1fr_1.2fr_1fr_2fr_100px] gap-3 items-end"
        >
          <div className="flex flex-col gap-1">
            <label
              htmlFor="input-tool"
              className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.05em]"
            >
              Product / Tool
            </label>
            <input
              id="input-tool"
              type="text"
              required
              maxLength={LIMITS.TOOL_NAME_MAX}
              value={toolName}
              onChange={(e) => setToolName(e.target.value)}
              placeholder="Select tile or type tool"
              className="bg-bg border border-surface-border text-ink font-body text-[0.82rem] px-2.5 h-[38px] rounded-[4px] placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="input-date"
              className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.05em]"
            >
              Date
            </label>
            <input
              id="input-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-bg border border-surface-border text-ink font-mono text-[0.78rem] px-2.5 h-[38px] rounded-[4px] tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.05em] flex justify-between items-center">
              <label htmlFor="input-time">Entry Time</label>
              <button
                type="button"
                onClick={() => setEntryTime(getNowHHMM())}
                className="text-accent underline cursor-pointer font-mono text-[0.62rem] hover:text-ink transition-colors"
              >
                Set Now
              </button>
            </div>
            <input
              id="input-time"
              type="time"
              required
              value={entryTime}
              onChange={(e) => setEntryTime(e.target.value)}
              className="bg-bg border border-surface-border text-ink font-mono text-[0.78rem] px-2.5 h-[38px] rounded-[4px] tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="input-rate"
              className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.05em]"
            >
              Price / Hour ($)
            </label>
            <input
              id="input-rate"
              type="number"
              step="0.50"
              min="0.50"
              max={LIMITS.RATE_MAX}
              required
              value={rateStr}
              onChange={(e) => setRateStr(e.target.value)}
              className="bg-bg border border-surface-border text-ink font-mono text-[0.82rem] font-semibold px-2.5 h-[38px] rounded-[4px] tabular-nums focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="input-customer"
              className="font-mono text-[0.65rem] text-ink-muted uppercase tracking-[0.05em]"
            >
              Customer (Opt.)
            </label>
            <input
              id="input-customer"
              type="text"
              list="saved-customers-datalist"
              maxLength={LIMITS.CUSTOMER_REF_NAME_MAX}
              value={customerInput}
              onChange={(e) => setCustomerInput(e.target.value)}
              placeholder="Name or phone"
              className="bg-bg border border-surface-border text-ink font-body text-[0.82rem] px-2.5 h-[38px] rounded-[4px] placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
            />
            <datalist id="saved-customers-datalist">
              {customers.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.phone}
                </option>
              ))}
            </datalist>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="h-[38px] bg-accent hover:bg-accent-hover text-white font-mono text-[0.8rem] font-bold uppercase tracking-[0.05em] flex items-center justify-center gap-1.5 rounded-[4px] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add_circle
            </span>
            <span>{saving ? '...' : 'Log'}</span>
          </button>
        </form>
      </section>

      {/* Section 2: Active Rentals & Shift Log */}
      <section
        aria-labelledby="ledger-heading"
        className="flex-1 min-h-0 bg-surface border border-surface-border rounded-[8px] px-5 py-4 flex flex-col gap-3.5 panel-shadow lg:overflow-hidden"
      >
        <div className="flex flex-wrap justify-between items-center gap-3 shrink-0">
          <div className="flex flex-wrap items-baseline gap-4">
            <h2
              id="ledger-heading"
              className="font-display text-[1.15rem] font-bold uppercase text-ink"
            >
              Active Rentals &amp; Shift Log
            </h2>
            <p className="font-body text-[0.75rem] text-ink-muted italic">
              Click Return &amp; Bill when a tool comes back to calculate total hours
            </p>
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setLedgerFilter('active')}
              className={`font-mono text-[0.7rem] px-3 py-1 rounded-full cursor-pointer border transition-colors whitespace-nowrap shrink-0 ${
                ledgerFilter === 'active'
                  ? 'bg-ink text-bg font-semibold border-ink'
                  : 'bg-transparent border-surface-border text-ink-muted hover:text-ink'
              }`}
            >
              Out Now ({activeRentals.length})
            </button>
            <button
              type="button"
              onClick={() => setLedgerFilter('today')}
              className={`font-mono text-[0.7rem] px-3 py-1 rounded-full cursor-pointer border transition-colors whitespace-nowrap shrink-0 ${
                ledgerFilter === 'today'
                  ? 'bg-ink text-bg font-semibold border-ink'
                  : 'bg-transparent border-surface-border text-ink-muted hover:text-ink'
              }`}
            >
              All Today ({todayCountLabel})
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-[200px] overflow-auto dark-scroll border border-surface-border rounded-[6px] bg-bg">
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
                  Customer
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
                  Price / Hr
                </th>
                <th
                  scope="col"
                  className="bg-surface-subtle border-b-2 border-surface-border font-mono text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-ink-muted px-4 py-2.5 sticky top-0 z-10"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="bg-surface-subtle border-b-2 border-surface-border font-mono text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-ink-muted px-4 py-2.5 sticky top-0 z-10 text-right"
                >
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [1, 2, 3].map((row) => (
                  <tr key={row} className="border-b border-white/[0.05] animate-pulse">
                    <td colSpan={7} className="px-4 py-4">
                      <div className="h-4 bg-surface-subtle rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : visibleRentals.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <p className="font-body italic text-[0.82rem] text-ink-muted">
                        {ledgerFilter === 'active'
                          ? 'No tools are currently out on rent.'
                          : 'No rentals logged yet in your shop ledger.'}
                      </p>
                      {showSeedButton && onSeedSample && (
                        <button
                          type="button"
                          disabled={seeding}
                          onClick={onSeedSample}
                          className="px-4 py-2 bg-transparent text-ink border border-surface-border rounded-[4px] font-mono text-[0.72rem] uppercase tracking-[0.04em] hover:border-accent hover:text-accent transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {seeding ? 'Loading Sample Data...' : 'Load Sample Ledger'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                visibleRentals.map((r) => {
                  const elapsed = computeElapsedLabel(r.date, r.entryTime, referenceDateForElapsed);
                  const isLongRunning =
                    r.status === 'warning' ||
                    elapsed.startsWith('2h') ||
                    elapsed.startsWith('3h') ||
                    elapsed.includes('d');

                  return (
                    <tr
                      key={r.id}
                      className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="px-4 py-3 text-[0.8rem] text-ink font-semibold font-body align-middle">
                        {r.toolName}
                      </td>
                      <td className="px-4 py-3 font-mono text-[0.75rem] text-ink-muted align-middle">
                        {r.customerName}
                      </td>
                      <td className="px-4 py-3 font-mono text-[0.75rem] text-ink-muted tabular-nums whitespace-nowrap align-middle">
                        {formatDisplayDate(r.date)}
                      </td>
                      <td className="px-4 py-3 font-mono text-[0.75rem] text-ink-muted tabular-nums whitespace-nowrap align-middle">
                        {formatDisplayTime(r.entryTime)}
                      </td>
                      <td className="px-4 py-3 font-mono text-[0.8rem] font-bold text-ink tabular-nums text-right whitespace-nowrap align-middle">
                        {formatCurrency(r.ratePerHour)} / hr
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap align-middle">
                        {r.status === 'returned' ? (
                          <span
                            role="status"
                            className="font-mono text-[0.68rem] px-2 py-[3px] rounded-[4px] font-semibold inline-flex items-center gap-1.5 bg-badge-teal-bg text-badge-teal border border-badge-teal/20 tabular-nums"
                          >
                            Returned • {formatCurrency(r.totalAmount)}
                          </span>
                        ) : isLongRunning ? (
                          <span
                            role="status"
                            className="font-mono text-[0.68rem] px-2 py-[3px] rounded-[4px] font-semibold inline-flex items-center gap-1.5 bg-badge-warn-bg text-badge-warn border border-badge-warn/20 tabular-nums"
                          >
                            Out • {elapsed}
                          </span>
                        ) : (
                          <span
                            role="status"
                            className="font-mono text-[0.68rem] px-2 py-[3px] rounded-[4px] font-semibold inline-flex items-center gap-1.5 bg-badge-teal-bg text-badge-teal border border-badge-teal/20 tabular-nums"
                          >
                            Out • {elapsed}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap align-middle">
                        {r.status === 'returned' ? (
                          <span className="font-mono text-[0.72rem] italic text-ink-muted">
                            Paid
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenReturn(r)}
                            className="bg-transparent border border-surface-border text-ink font-mono text-[0.72rem] px-3 py-[5px] rounded-[4px] font-medium hover:border-accent hover:text-accent transition-colors cursor-pointer"
                          >
                            Return &amp; Bill
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
