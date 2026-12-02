'use client';

import { useState } from 'react';
import { Clock, RefreshCw, ShieldAlert, CheckCircle2, Database } from 'lucide-react';
import type { SchedulerConfig, ScrapeRunLog } from '@/types/travel';

interface SourcesPanelProps {
  scheduler: SchedulerConfig;
  scrapeLogs: ScrapeRunLog[];
  onRefresh: () => Promise<void>;
  onScanNow: () => Promise<void>;
  scanning: boolean;
}

export function SourcesPanel({
  scheduler,
  scrapeLogs,
  onRefresh,
  onScanNow,
  scanning,
}: SourcesPanelProps) {
  const [intervalMinutes, setIntervalMinutes] = useState(scheduler.intervalMinutes || 30);
  const [updating, setUpdating] = useState(false);

  const latestLog = scrapeLogs[0];

  async function updateScheduler(enabled: boolean, minutes: number) {
    setUpdating(true);
    try {
      await fetch('/api/scheduler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled, intervalMinutes: minutes }),
      });
      await onRefresh();
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Scheduler Card */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-600" />
            Background Auto-Refresh Scheduler
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Polls RSS feeds and Expedia/Booking.com adapters on a recurring interval. External cron
            endpoint also available at <code className="bg-slate-100 px-1.5 py-0.5 rounded">GET /api/cron/refresh</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={intervalMinutes}
            onChange={(e) => {
              const val = Number(e.target.value);
              setIntervalMinutes(val);
              if (scheduler.enabled) {
                void updateScheduler(true, val);
              }
            }}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
          >
            <option value={5}>Every 5 min</option>
            <option value={15}>Every 15 min</option>
            <option value={30}>Every 30 min</option>
            <option value={60}>Every 60 min</option>
          </select>

          <button
            disabled={updating}
            onClick={() => updateScheduler(!scheduler.enabled, intervalMinutes)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              scheduler.enabled
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
            }`}
          >
            {scheduler.enabled ? 'Auto-Polling: ON' : 'Auto-Polling: OFF'}
          </button>

          <button
            disabled={scanning}
            onClick={onScanNow}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} />
            Run Scan Now
          </button>
        </div>
      </div>

      {/* Latest Provider Diagnostics */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Database className="h-4 w-4 text-indigo-600" />
          Deal Parsers & Adapter Health
        </h3>

        {!latestLog ? (
          <p className="text-sm text-slate-500">
            No scan has been executed yet. Click <strong>Run Scan Now</strong> to test live RSS feeds and Expedia/Booking.com adapters.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {latestLog.providers.map((p) => (
              <div
                key={p.source}
                className="rounded-xl border border-slate-200 p-4 flex items-start justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900">{p.label}</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        p.status === 'ok'
                          ? 'bg-emerald-100 text-emerald-800'
                          : p.status === 'blocked'
                            ? 'bg-amber-100 text-amber-800'
                            : p.status === 'fallback'
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {p.status === 'ok' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <ShieldAlert className="h-3 w-3" />
                      )}
                      {p.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{p.message}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-slate-900">{p.dealsFound} deals</p>
                  <p className="text-[11px] text-slate-400">{p.durationMs}ms</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Scan History */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3">
          Recent Scan Runs ({scrapeLogs.length})
        </h3>
        {scrapeLogs.length === 0 ? (
          <p className="text-sm text-slate-500">No scan history yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Finished</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Deals Found</th>
                  <th className="py-2 pr-4">New Deals</th>
                  <th className="py-2">Alerts Triggered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scrapeLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-4 text-slate-700">
                      {new Date(log.finishedAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold uppercase text-slate-700">
                      {log.status}
                    </td>
                    <td className="py-2.5 pr-4">{log.dealsFound}</td>
                    <td className="py-2.5 pr-4">{log.newDeals}</td>
                    <td className="py-2.5 font-semibold text-indigo-600">
                      {log.alertsTriggered}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
