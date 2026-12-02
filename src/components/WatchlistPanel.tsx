'use client';

import { useEffect, useState } from 'react';
import { Bell, Plus, Trash2, CheckCircle2, Power } from 'lucide-react';
import type { DealAlert, DealType, WatchlistRule } from '@/types/travel';

interface WatchlistPanelProps {
  watchlist: WatchlistRule[];
  alerts: DealAlert[];
  defaultOriginCode?: string;
  onRefresh: () => Promise<void>;
}

const US_AIRPORTS = ['ANY', 'JFK', 'LGA', 'EWR', 'LAX', 'ORD', 'SFO', 'MIA', 'DFW', 'ATL', 'BOS', 'SEA', 'DEN', 'IAH', 'PHX', 'MSP', 'DTW', 'CLT', 'HNL', 'OGG', 'LAS', 'MCO', 'SJU', 'CUN'];

export function WatchlistPanel({
  watchlist,
  alerts,
  defaultOriginCode,
  onRefresh,
}: WatchlistPanelProps) {
  const [name, setName] = useState('');
  const [originCode, setOriginCode] = useState(
    defaultOriginCode && defaultOriginCode !== 'ALL' ? defaultOriginCode : 'ORD'
  );
  const [destinationCode, setDestinationCode] = useState('ANY');
  const [dealType, setDealType] = useState<'all' | DealType>('all');
  const [maxPrice, setMaxPrice] = useState('450');
  const [minDiscountPercent, setMinDiscountPercent] = useState('25');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (defaultOriginCode && defaultOriginCode !== 'ALL') {
      setOriginCode(defaultOriginCode);
    }
  }, [defaultOriginCode]);

  async function handleCreateRule(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          originCode,
          destinationCode,
          dealType,
          maxPrice: Number(maxPrice),
          minDiscountPercent: Number(minDiscountPercent),
        }),
      });
      setName('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function toggleRule(rule: WatchlistRule) {
    await fetch(`/api/watchlist/${rule.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !rule.enabled }),
    });
    await onRefresh();
  }

  async function deleteRule(id: string) {
    await fetch(`/api/watchlist/${id}`, { method: 'DELETE' });
    await onRefresh();
  }

  async function markAllRead() {
    await fetch('/api/alerts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAllRead: true }),
    });
    await onRefresh();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Create + Active Rules */}
      <div className="lg:col-span-7 space-y-6">
        <form
          onSubmit={handleCreateRule}
          className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              New Price-Drop Watchlist Rule
            </h2>
            <span className="text-xs text-slate-500">Instant match on scan</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Rule Name (optional)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Winter Escape to Miami under $500"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Origin Airport
              </label>
              <select
                value={originCode}
                onChange={(e) => setOriginCode(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
              >
                {US_AIRPORTS.map((code) => (
                  <option key={code} value={code}>
                    {code === 'ANY' ? 'Any US Origin' : code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Destination Airport
              </label>
              <select
                value={destinationCode}
                onChange={(e) => setDestinationCode(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
              >
                {US_AIRPORTS.map((code) => (
                  <option key={code} value={code}>
                    {code === 'ANY' ? 'Any Destination' : code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Deal Type
              </label>
              <select
                value={dealType}
                onChange={(e) => setDealType(e.target.value as 'all' | DealType)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">Flights & Bundles</option>
                <option value="flight">Flights Only</option>
                <option value="bundle">Flight + Hotel Bundles</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Max Price ($)
                </label>
                <input
                  type="number"
                  min={50}
                  max={5000}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Min % Off
                </label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={minDiscountPercent}
                  onChange={(e) => setMinDiscountPercent(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Adding Rule...' : 'Add Watchlist Rule'}
          </button>
        </form>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Active Watchlist Rules ({watchlist.length})
          </h3>
          {watchlist.length === 0 ? (
            <p className="text-sm text-slate-500">No watchlist rules yet.</p>
          ) : (
            <div className="space-y-2.5">
              {watchlist.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">
                        {rule.name}
                      </span>
                      <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-700 uppercase">
                        {rule.dealType}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {rule.originCode} → {rule.destinationCode} • Max ${rule.maxPrice} • Min{' '}
                      {rule.minDiscountPercent}% off
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => toggleRule(rule)}
                      className={`rounded-lg p-2 text-xs font-medium transition ${
                        rule.enabled
                          ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                          : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                      }`}
                      title={rule.enabled ? 'Pause rule' : 'Enable rule'}
                    >
                      <Power className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteRule(rule.id)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                      title="Delete rule"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Triggered Alerts */}
      <div className="lg:col-span-5">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Bell className="h-4 w-4 text-indigo-600" />
              Triggered Price Alerts ({alerts.length})
            </h3>
            {alerts.some((a) => !a.read) && (
              <button
                onClick={markAllRead}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          {alerts.length === 0 ? (
            <p className="text-sm text-slate-500">
              No alerts triggered yet. Add a rule or run a deal scan.
            </p>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`rounded-xl border p-3.5 transition ${
                    alert.read
                      ? 'border-slate-100 bg-slate-50/50'
                      : 'border-indigo-200 bg-indigo-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-indigo-700">
                      {alert.ruleName}
                    </span>
                    {!alert.read && (
                      <span className="h-2 w-2 rounded-full bg-indigo-600" />
                    )}
                  </div>
                  <p className="text-sm font-bold text-slate-900 mt-1">
                    {alert.dealTitle}
                  </p>
                  <div className="flex items-center justify-between text-xs text-slate-600 mt-1.5">
                    <span>
                      {alert.originCode} → {alert.destinationCode} • {alert.sourceLabel}
                    </span>
                    <span className="font-bold text-emerald-700">
                      ${alert.price} ({alert.discountPercent}% off)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
