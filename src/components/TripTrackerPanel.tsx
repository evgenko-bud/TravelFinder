'use client';

import { useState } from 'react';
import { CalendarCheck, ExternalLink, Plus, Trash2, TrendingDown } from 'lucide-react';
import { ORIGIN_OPTIONS } from '@/lib/airports';
import { buildBookingLinks } from '@/lib/deepLinks';
import type { DealType, TrackedTrip } from '@/types/travel';

interface TripTrackerPanelProps {
  trips: TrackedTrip[];
  defaultOriginCode?: string;
  onRefresh: () => Promise<void>;
}

export function TripTrackerPanel({
  trips,
  defaultOriginCode,
  onRefresh,
}: TripTrackerPanelProps) {
  const [originCode, setOriginCode] = useState(
    defaultOriginCode && defaultOriginCode !== 'ALL' ? defaultOriginCode : 'ORD'
  );
  const [destinationCode, setDestinationCode] = useState('MIA');
  const [departDate, setDepartDate] = useState('2027-01-16');
  const [returnDate, setReturnDate] = useState('2027-01-20');
  const [dealType, setDealType] = useState<DealType>('flight');
  const [targetPrice, setTargetPrice] = useState('200');
  const [saving, setSaving] = useState(false);

  async function handlePinTrip(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originCode,
          destinationCode: destinationCode.trim().toUpperCase(),
          departDate,
          returnDate,
          dealType,
          targetPrice: targetPrice ? Number(targetPrice) : undefined,
        }),
      });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/trips/${id}`, { method: 'DELETE' });
    await onRefresh();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handlePinTrip}
        className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4 self-start"
      >
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Pin Specific Trip to Track
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Monitor a specific route and exact dates. Alerts trigger when the price hits a new low or drops below your target.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Origin / Metro
            </label>
            <select
              value={originCode}
              onChange={(e) => setOriginCode(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
            >
              {ORIGIN_OPTIONS.filter((o) => o.code !== 'ALL').map((o) => (
                <option key={o.code} value={o.code}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Destination IATA
            </label>
            <input
              type="text"
              maxLength={3}
              required
              value={destinationCode}
              onChange={(e) => setDestinationCode(e.target.value.toUpperCase())}
              placeholder="MIA"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold uppercase focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Depart Date
            </label>
            <input
              type="date"
              required
              value={departDate}
              onChange={(e) => setDepartDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Return Date
            </label>
            <input
              type="date"
              required
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Trip Type
            </label>
            <select
              value={dealType}
              onChange={(e) => setDealType(e.target.value as DealType)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="flight">Flight Only</option>
              <option value="bundle">Flight + Hotel Bundle</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Target Price ($)
            </label>
            <input
              type="number"
              min={30}
              max={5000}
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition"
        >
          <Plus className="h-4 w-4" />
          {saving ? 'Pinning Trip...' : 'Pin Trip for Tracking'}
        </button>
      </form>

      <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3">
          Tracked Trips ({trips.length})
        </h3>
        {trips.length === 0 ? (
          <p className="text-sm text-slate-500">
            No pinned trips yet. Pin a specific route and dates on the left to track price drops on every scan.
          </p>
        ) : (
          <div className="space-y-3">
            {trips.map((trip) => {
              const links = buildBookingLinks({
                originCode: trip.originCode,
                destinationCode: trip.destinationCode,
                departDate: trip.departDate,
                returnDate: trip.returnDate,
                dealType: trip.dealType,
              });
              const hitTarget =
                trip.targetPrice !== undefined &&
                trip.lastPrice !== undefined &&
                trip.lastPrice <= trip.targetPrice;

              return (
                <div
                  key={trip.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {trip.originCode} → {trip.destinationCode}
                      </span>
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                        {trip.dealType}
                      </span>
                      {hitTarget && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          <TrendingDown className="h-3 w-3" /> Target Hit!
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {trip.departDate} → {trip.returnDate}
                      {trip.targetPrice ? ` • Target ≤ $${trip.targetPrice}` : ''}
                    </p>
                    <p className="text-xs text-slate-700 mt-1">
                      Latest:{' '}
                      <strong className="text-slate-900">
                        {trip.lastPrice ? `$${trip.lastPrice}` : 'Awaiting scan'}
                      </strong>
                      {trip.lowestPrice ? ` • Lowest seen: $${trip.lowestPrice}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={links.googleFlightsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Check Fare <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleDelete(trip.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Remove tracked trip"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
