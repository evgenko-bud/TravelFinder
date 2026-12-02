'use client';

import { useCallback, useEffect, useState } from 'react';
import { BellPlus, Compass, Plane, Search, ExternalLink } from 'lucide-react';
import type { TravelDeal } from '@/types/travel';

interface UsPriceExplorerProps {
  defaultAirportCode: string;
  onSelectDeal: (deal: TravelDeal) => void;
  onAlertCreated: () => Promise<void>;
}

const EXPLORE_AIRPORTS = [
  { code: 'ALL', label: 'Any US Airport' },
  { code: 'JFK', label: 'New York (JFK)' },
  { code: 'LGA', label: 'New York (LGA)' },
  { code: 'EWR', label: 'Newark (EWR)' },
  { code: 'LAX', label: 'Los Angeles (LAX)' },
  { code: 'ORD', label: 'Chicago (ORD)' },
  { code: 'SFO', label: 'San Francisco (SFO)' },
  { code: 'MIA', label: 'Miami (MIA)' },
  { code: 'DFW', label: 'Dallas (DFW)' },
  { code: 'ATL', label: 'Atlanta (ATL)' },
  { code: 'BOS', label: 'Boston (BOS)' },
  { code: 'SEA', label: 'Seattle (SEA)' },
  { code: 'DEN', label: 'Denver (DEN)' },
  { code: 'IAH', label: 'Houston (IAH)' },
  { code: 'PHX', label: 'Phoenix (PHX)' },
  { code: 'IAD', label: 'Washington Dulles (IAD)' },
];

const QUICK_CAPS = [150, 250, 350, 450];

export function UsPriceExplorer({
  defaultAirportCode,
  onSelectDeal,
  onAlertCreated,
}: UsPriceExplorerProps) {
  const [airport, setAirport] = useState(defaultAirportCode || 'ALL');
  const [maxPrice, setMaxPrice] = useState('300');
  const [matches, setMatches] = useState<TravelDeal[]>([]);
  const [loading, setLoading] = useState(false);
  const [alertSaved, setAlertSaved] = useState(false);

  useEffect(() => {
    if (defaultAirportCode) {
      setAirport(defaultAirportCode);
    }
  }, [defaultAirportCode]);

  const checkFlights = useCallback(async () => {
    setLoading(true);
    try {
      const cap = Math.max(20, Number(maxPrice) || 300);
      const params = new URLSearchParams({
        type: 'flight',
        origin: airport || 'ALL',
        maxPrice: String(cap),
        usOnly: 'true',
        sort: 'price',
      });
      const res = await fetch(`/api/deals?${params.toString()}`);
      const data = await res.json();
      setMatches(data.deals ?? []);
    } finally {
      setLoading(false);
    }
  }, [airport, maxPrice]);

  useEffect(() => {
    void checkFlights();
  }, [checkFlights]);

  async function handleCreateAnywhereAlert() {
    const cap = Math.max(20, Number(maxPrice) || 300);
    const originLabel = airport === 'ALL' ? 'ANY' : airport;
    await fetch('/api/watchlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `${originLabel} → Any US Destination ≤ $${cap}`,
        originCode: originLabel,
        destinationCode: 'ANY',
        dealType: 'flight',
        maxPrice: cap,
        minDiscountPercent: 0,
      }),
    });
    setAlertSaved(true);
    setTimeout(() => setAlertSaved(false), 3000);
    await onAlertCreated();
  }

  return (
    <section className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              US Anywhere Flight Price Checker
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Check flights under your target budget to <strong>any US destination</strong> from your chosen airport.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={
              EXPLORE_AIRPORTS.some((a) => a.code === airport) ? airport : 'CUSTOM'
            }
            onChange={(e) => {
              if (e.target.value !== 'CUSTOM') setAirport(e.target.value);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            {EXPLORE_AIRPORTS.map((a) => (
              <option key={a.code} value={a.code}>
                {a.label}
              </option>
            ))}
            {!EXPLORE_AIRPORTS.some((a) => a.code === airport) && (
              <option value="CUSTOM">Custom ({airport})</option>
            )}
          </select>

          <input
            type="text"
            maxLength={3}
            value={airport === 'ALL' ? '' : airport}
            onChange={(e) => setAirport(e.target.value.toUpperCase() || 'ALL')}
            placeholder="IATA"
            aria-label="Custom departure airport IATA code"
            className="w-20 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold uppercase placeholder:normal-case focus:border-emerald-500 focus:outline-none"
          />

          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
              $
            </span>
            <input
              type="number"
              min={25}
              max={3000}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              aria-label="Maximum flight price in USD"
              className="w-28 rounded-xl border border-slate-200 pl-6 pr-3 py-2 text-xs font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="hidden sm:flex items-center gap-1">
            {QUICK_CAPS.map((cap) => (
              <button
                key={cap}
                type="button"
                onClick={() => setMaxPrice(String(cap))}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  Number(maxPrice) === cap
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ≤ ${cap}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void checkFlights()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition"
          >
            <Search className="h-3.5 w-3.5" />
            {loading ? 'Checking...' : 'Check'}
          </button>
        </div>
      </div>

      {/* Results Strip */}
      <div className="border-t border-slate-100 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="text-xs font-semibold text-slate-600">
            Found <span className="text-slate-900 font-bold">{matches.length}</span> US
            flight{matches.length === 1 ? '' : 's'} under{' '}
            <span className="text-emerald-700 font-bold">${Number(maxPrice) || 300}</span>{' '}
            {airport === 'ALL' ? 'from any US airport' : `from ${airport}`}
          </p>

          <button
            type="button"
            onClick={() => void handleCreateAnywhereAlert()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
          >
            <BellPlus className="h-3.5 w-3.5" />
            {alertSaved
              ? 'Alert Rule Saved!'
              : `Alert me for any US flight ≤ $${Number(maxPrice) || 300}`}
          </button>
        </div>

        {matches.length === 0 ? (
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 text-xs text-slate-500">
            No US flights currently under ${Number(maxPrice) || 300} from{' '}
            {airport === 'ALL' ? 'any US airport' : airport}. Try raising the max price or
            save an alert above so you catch the next drop.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {matches.map((deal) => (
              <div
                key={`explore-${deal.id}`}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex items-center justify-between gap-3 hover:border-emerald-300 transition"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Plane className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">
                      {deal.originCode} → {deal.destinationCity} ({deal.destinationCode})
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {deal.airline} • {deal.stops === 0 ? 'Nonstop' : `${deal.stops} stop`} •{' '}
                    {deal.departDate}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectDeal(deal)}
                    className="text-[11px] font-semibold text-indigo-600 hover:underline mt-1"
                  >
                    Price history ({deal.discountPercent}% off)
                  </button>
                </div>

                <div className="text-right shrink-0 flex flex-col items-end gap-1">
                  <span className="text-lg font-extrabold text-emerald-700">
                    ${deal.price}
                  </span>
                  <a
                    href={deal.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900"
                  >
                    {deal.sourceLabel}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
