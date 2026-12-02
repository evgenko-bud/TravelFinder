'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plane,
  Building2,
  Sparkles,
  RefreshCw,
  Bell,
  Search,
  SlidersHorizontal,
  TrendingDown,
  Activity,
  ExternalLink,
  MapPin,
  BookmarkCheck,
} from 'lucide-react';
import { DealModal } from '@/components/DealModal';
import { WatchlistPanel } from '@/components/WatchlistPanel';
import { SourcesPanel } from '@/components/SourcesPanel';
import { UsPriceExplorer } from '@/components/UsPriceExplorer';
import { BundleBuilderPanel } from '@/components/BundleBuilderPanel';
import { TripTrackerPanel } from '@/components/TripTrackerPanel';
import { ORIGIN_OPTIONS } from '@/lib/airports';
import { buildBookingLinks } from '@/lib/deepLinks';
import type {
  DealAlert,
  SchedulerConfig,
  ScrapeRunLog,
  TrackedTrip,
  TravelDeal,
  WatchlistRule,
} from '@/types/travel';

type TabId = 'deals' | 'bundles' | 'trips' | 'watchlist' | 'sources';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabId>('deals');
  const [deals, setDeals] = useState<TravelDeal[]>([]);
  const [watchlist, setWatchlist] = useState<WatchlistRule[]>([]);
  const [alerts, setAlerts] = useState<DealAlert[]>([]);
  const [trackedTrips, setTrackedTrips] = useState<TrackedTrip[]>([]);
  const [scrapeLogs, setScrapeLogs] = useState<ScrapeRunLog[]>([]);
  const [scheduler, setScheduler] = useState<SchedulerConfig>({
    enabled: false,
    intervalMinutes: 30,
    apiIntervalHours: 6,
  });

  // Filters
  const [dealType, setDealType] = useState<'all' | 'flight' | 'bundle'>('all');
  const [origin, setOrigin] = useState('ALL');
  const [source, setSource] = useState('all');
  const [maxPrice, setMaxPrice] = useState('1500');
  const [query, setQuery] = useState('');
  const [nonstopOnly, setNonstopOnly] = useState(false);
  const [weekendOnly, setWeekendOnly] = useState(false);
  const [excludeBudget, setExcludeBudget] = useState(false);
  const [sort, setSort] = useState<'score' | 'price' | 'discount' | 'newest'>('score');

  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanBanner, setScanBanner] = useState<string | null>(null);
  const [selectedDeal, setSelectedDeal] = useState<TravelDeal | null>(null);

  // Saved Departure / Local Deals Preferences
  const [homeAirportCode, setHomeAirportCode] = useState('ALL');
  const [onlyLocalDeals, setOnlyLocalDeals] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSavedMsg, setPrefsSavedMsg] = useState<string | null>(null);
  const [prefsHydrated, setPrefsHydrated] = useState(false);

  // Hydrate saved departure preferences once on mount
  useEffect(() => {
    async function hydratePreferences() {
      try {
        const res = await fetch('/api/preferences');
        const data = await res.json();
        const prefs = data.preferences;
        if (prefs) {
          setHomeAirportCode(prefs.homeAirportCode ?? 'ALL');
          setOnlyLocalDeals(Boolean(prefs.onlyLocalDeals));
          if (prefs.onlyLocalDeals && prefs.homeAirportCode && prefs.homeAirportCode !== 'ALL') {
            setOrigin(prefs.homeAirportCode);
          }
        }
      } finally {
        setPrefsHydrated(true);
      }
    }
    void hydratePreferences();
  }, []);

  async function handleSavePreferences(nextAirport = homeAirportCode, nextLocalOnly = onlyLocalDeals) {
    setSavingPrefs(true);
    setPrefsSavedMsg(null);
    try {
      const normalized = nextAirport.trim().toUpperCase() || 'ALL';
      const effectiveLocalOnly = nextLocalOnly && normalized !== 'ALL';
      const res = await fetch('/api/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          homeAirportCode: normalized,
          onlyLocalDeals: effectiveLocalOnly,
        }),
      });
      const data = await res.json();
      if (data.preferences) {
        setHomeAirportCode(data.preferences.homeAirportCode);
        setOnlyLocalDeals(data.preferences.onlyLocalDeals);
        if (data.preferences.onlyLocalDeals && data.preferences.homeAirportCode !== 'ALL') {
          setOrigin(data.preferences.homeAirportCode);
        } else if (!data.preferences.onlyLocalDeals) {
          setOrigin('ALL');
        }
        setPrefsSavedMsg('Saved');
        setTimeout(() => setPrefsSavedMsg(null), 2500);
      }
    } finally {
      setSavingPrefs(false);
    }
  }

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        type: dealType,
        origin,
        source,
        maxPrice,
        q: query,
        nonstopOnly: String(nonstopOnly),
        weekendOnly: String(weekendOnly),
        excludeBudget: String(excludeBudget),
        sort,
      });

      const [dealsRes, watchRes, alertsRes, schedRes, tripsRes] = await Promise.all([
        fetch(`/api/deals?${params.toString()}`),
        fetch('/api/watchlist'),
        fetch('/api/alerts'),
        fetch('/api/scheduler'),
        fetch('/api/trips'),
      ]);

      const dealsJson = await dealsRes.json();
      const watchJson = await watchRes.json();
      const alertsJson = await alertsRes.json();
      const schedJson = await schedRes.json();
      const tripsJson = await tripsRes.json();

      setDeals(dealsJson.deals ?? []);
      setWatchlist(watchJson.watchlist ?? []);
      setAlerts(alertsJson.alerts ?? []);
      setTrackedTrips(tripsJson.trackedTrips ?? []);
      setScheduler(
        schedJson.scheduler ?? {
          enabled: false,
          intervalMinutes: 30,
          apiIntervalHours: 6,
        }
      );
      setScrapeLogs(schedJson.scrapeLogs ?? []);
    } finally {
      setLoading(false);
    }
  }, [dealType, origin, source, maxPrice, query, nonstopOnly, weekendOnly, excludeBudget, sort]);

  useEffect(() => {
    if (!prefsHydrated) return;
    void loadAll();
  }, [loadAll, prefsHydrated]);

  async function handleScanNow(mode: 'auto' | 'force' | 'skip' = 'auto') {
    setScanning(true);
    setScanBanner(null);
    try {
      const res = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json();
      await loadAll();
      const apiNote = data.apiExecuted
        ? 'including live APIs'
        : 'API sources skipped to save quota';
      setScanBanner(
        `Scan complete (${apiNote}): ${data.log?.dealsFound ?? 0} deals checked (${data.newAlertsCount ?? 0} new alerts).`
      );
    } catch {
      setScanBanner('Scan encountered an error. Check Sources tab.');
    } finally {
      setScanning(false);
    }
  }

  const unreadCount = useMemo(
    () => alerts.filter((a) => !a.read).length,
    [alerts]
  );

  const stats = useMemo(() => {
    if (deals.length === 0) {
      return { avgSavings: 0, bestBundle: null as TravelDeal | null };
    }
    const avgSavings = Math.round(
      deals.reduce((acc, d) => acc + d.discountPercent, 0) / deals.length
    );
    const bundles = deals.filter((d) => d.dealType === 'bundle');
    const bestBundle =
      bundles.sort((a, b) => b.dealScore - a.dealScore)[0] ?? null;
    return { avgSavings, bestBundle };
  }, [deals]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Plane className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900">
                TravelFinder <span className="text-indigo-600">US</span>
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Flights & Flight+Hotel Bundles • Expedia, Booking.com & US Deal Feeds
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            <button
              onClick={() => setActiveTab('deals')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'deals'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Deals Feed
            </button>
            <button
              onClick={() => setActiveTab('bundles')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'bundles'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bundle Builder
            </button>
            <button
              onClick={() => setActiveTab('trips')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'trips'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Trip Tracker ({trackedTrips.length})
            </button>
            <button
              onClick={() => setActiveTab('watchlist')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition flex items-center gap-1.5 ${
                activeTab === 'watchlist'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Watchlist &amp; Alerts
              {unreadCount > 0 && (
                <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('sources')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'sources'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sources
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActiveTab('watchlist')}
              className="relative rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="Alerts"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => void handleScanNow('auto')}
              disabled={scanning}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition"
            >
              <RefreshCw className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} />
              {scanning ? 'Scanning...' : 'Scan Deals Now'}
            </button>
          </div>
        </div>

        {/* Mobile Tabs */}
        <div className="flex md:hidden border-t border-slate-100 px-3 py-2 gap-1 overflow-x-auto">
          {(['deals', 'bundles', 'trips', 'watchlist', 'sources'] as TabId[]).map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                activeTab === t
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600'
              }`}
            >
              {t === 'watchlist' ? `Alerts (${unreadCount})` : t}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {scanBanner && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs sm:text-sm font-medium text-indigo-900 flex items-center justify-between">
            <span>{scanBanner}</span>
            <button
              onClick={() => setScanBanner(null)}
              className="text-indigo-600 font-bold ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Matching US Deals</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{deals.length}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Flights & Bundles</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Avg. Savings vs Typical</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1 flex items-center gap-1.5">
              {stats.avgSavings}%
              <TrendingDown className="h-5 w-5" />
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Scored against 30d avg</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Top Bundle Deal</p>
            <p className="text-2xl font-extrabold text-purple-700 mt-1">
              {stats.bestBundle ? `$${stats.bestBundle.price}` : '—'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              {stats.bestBundle
                ? `${stats.bestBundle.originCode} → ${stats.bestBundle.destinationCode} (${stats.bestBundle.sourceLabel})`
                : 'No bundles in filter'}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Auto-Refresh</p>
            <p className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-1.5">
              <Activity
                className={`h-4 w-4 ${
                  scheduler.enabled ? 'text-emerald-500' : 'text-slate-400'
                }`}
              />
              {scheduler.enabled ? `Every ${scheduler.intervalMinutes}m` : 'Manual'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {unreadCount} unread price alerts
            </p>
          </div>
        </div>

        {activeTab === 'deals' && (
          <>
            {/* Saved Departure Location Bar */}
            <section className="rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-sky-50 border border-indigo-100 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    My Departure Location
                  </h2>
                  <p className="text-xs text-slate-600">
                    Save your home US airport to catch only local departures.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={
                    ORIGIN_OPTIONS.some((h) => h.code === homeAirportCode)
                      ? homeAirportCode
                      : 'CUSTOM'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'CUSTOM') return;
                    setHomeAirportCode(val);
                    if (val === 'ALL') setOnlyLocalDeals(false);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                >
                  {ORIGIN_OPTIONS.map((h) => (
                    <option key={h.code} value={h.code}>
                      {h.label}
                    </option>
                  ))}
                  {!ORIGIN_OPTIONS.some((h) => h.code === homeAirportCode) && (
                    <option value="CUSTOM">Custom ({homeAirportCode})</option>
                  )}
                </select>

                <input
                  type="text"
                  maxLength={3}
                  value={homeAirportCode === 'ALL' ? '' : homeAirportCode}
                  onChange={(e) =>
                    setHomeAirportCode(e.target.value.toUpperCase() || 'ALL')
                  }
                  placeholder="IATA (e.g. ORD)"
                  aria-label="Custom 3-letter departure airport code"
                  className="w-28 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold uppercase placeholder:normal-case focus:border-indigo-500 focus:outline-none"
                />

                <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={onlyLocalDeals}
                    disabled={homeAirportCode === 'ALL'}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setOnlyLocalDeals(checked);
                      void handleSavePreferences(homeAirportCode, checked);
                    }}
                    className="h-3.5 w-3.5 accent-indigo-600 rounded"
                  />
                  Only local deals
                </label>

                <button
                  type="button"
                  disabled={savingPrefs}
                  onClick={() => void handleSavePreferences()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 transition"
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  {savingPrefs ? 'Saving...' : 'Save'}
                </button>

                {prefsSavedMsg && (
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                    {prefsSavedMsg}
                  </span>
                )}
              </div>
            </section>

            {/* US Anywhere Flight Price Checker */}
            <UsPriceExplorer
              defaultAirportCode={homeAirportCode}
              onSelectDeal={(deal) => setSelectedDeal(deal)}
              onAlertCreated={loadAll}
            />

            {/* Filter Controls */}
            <section className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                {/* Flight vs Bundle Toggle */}
                <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start">
                  {(
                    [
                      { id: 'all', label: 'All Deals' },
                      { id: 'flight', label: 'Flights Only' },
                      { id: 'bundle', label: 'Flight + Hotel Bundles' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setDealType(item.id)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                        dealType === item.id
                          ? 'bg-white text-indigo-700 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Search Box */}
                <div className="relative flex-1 max-w-md">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search city, airport (MIA, HNL), or hotel..."
                    className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 border-t border-slate-100">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    US Origin Hub
                  </label>
                  <select
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium bg-white"
                  >
                    {ORIGIN_OPTIONS.map((h) => (
                      <option key={h.code} value={h.code}>
                        {h.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Source
                  </label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium bg-white"
                  >
                    <option value="all">All Sources</option>
                    <option value="expedia">Expedia</option>
                    <option value="booking">Booking.com</option>
                    <option value="theflightdeal">The Flight Deal</option>
                    <option value="secretflying">Secret Flying</option>
                    <option value="sample">US Curated Feed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Max Price: ${maxPrice}
                  </label>
                  <input
                    type="range"
                    min={150}
                    max={1800}
                    step={50}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full accent-indigo-600 mt-2"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
                    <SlidersHorizontal className="h-3 w-3" /> Sort By
                  </label>
                  <select
                    value={sort}
                    onChange={(e) =>
                      setSort(e.target.value as 'score' | 'price' | 'discount' | 'newest')
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium bg-white"
                  >
                    <option value="score">Best Deal Score</option>
                    <option value="price">Lowest Price</option>
                    <option value="discount">Biggest % Savings</option>
                    <option value="newest">Most Recent</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
                <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={nonstopOnly}
                    onChange={(e) => setNonstopOnly(e.target.checked)}
                    className="h-3.5 w-3.5 accent-indigo-600"
                  />
                  Nonstop only
                </label>
                <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={weekendOnly}
                    onChange={(e) => setWeekendOnly(e.target.checked)}
                    className="h-3.5 w-3.5 accent-indigo-600"
                  />
                  Weekend trips (Thu–Mon)
                </label>
                <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={excludeBudget}
                    onChange={(e) => setExcludeBudget(e.target.checked)}
                    className="h-3.5 w-3.5 accent-indigo-600"
                  />
                  Exclude ultra-low-cost carriers
                </label>
              </div>
            </section>

            {/* Deals Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse"
                  />
                ))}
              </div>
            ) : deals.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
                <p className="text-base font-bold text-slate-800">
                  No deals match your current filters
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  Try raising the max price slider or switching origin to All US Origins.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {deals.map((deal) => (
                  <article
                    key={deal.id}
                    className="group rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-indigo-200 transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            deal.dealType === 'bundle'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {deal.dealType === 'bundle' ? (
                            <>
                              <Building2 className="h-3 w-3" /> Bundle
                            </>
                          ) : (
                            <>
                              <Plane className="h-3 w-3" /> Flight
                            </>
                          )}
                        </span>

                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                          <Sparkles className="h-3 w-3" />
                          Score {deal.dealScore}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-xs font-bold tracking-wide text-indigo-600 uppercase">
                          {deal.originCode} → {deal.destinationCode} • {deal.sourceLabel}
                        </p>
                        <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                          {deal.discountPercent}% OFF
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 mt-1.5 line-clamp-2">
                        {deal.title}
                      </h3>

                      <p className="text-xs text-slate-500 mt-1.5">
                        {deal.airline} • {deal.stops === 0 ? 'Nonstop' : `${deal.stops} stop`} •{' '}
                        {deal.departDate} – {deal.returnDate}
                      </p>

                      {deal.hotelName && (
                        <p className="text-xs font-medium text-purple-800 bg-purple-50 rounded-lg px-2.5 py-1.5 mt-2.5">
                          🏨 {deal.hotelName}{' '}
                          {deal.hotelStars ? `• ${deal.hotelStars}★` : ''}
                          {deal.nights ? ` • ${deal.nights} nights` : ''}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-end justify-between gap-3">
                      <div>
                        <span className="text-xs text-slate-400 line-through mr-2">
                          ${deal.typicalPrice}
                        </span>
                        <span className="text-2xl font-extrabold text-slate-900">
                          ${deal.price}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedDeal(deal)}
                          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                        >
                          Price History
                        </button>
                        <a
                          href={
                            buildBookingLinks({
                              originCode: deal.originCode,
                              destinationCode: deal.destinationCode,
                              departDate: deal.departDate,
                              returnDate: deal.returnDate,
                              dealType: deal.dealType,
                              source: deal.source,
                              fallbackUrl: deal.sourceUrl,
                            }).primaryUrl
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-xl bg-indigo-600 p-2 text-white hover:bg-indigo-700 transition"
                          title={`Book on ${deal.sourceLabel}`}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'bundles' && (
          <BundleBuilderPanel defaultOriginCode={homeAirportCode} />
        )}

        {activeTab === 'trips' && (
          <TripTrackerPanel
            trips={trackedTrips}
            defaultOriginCode={homeAirportCode}
            onRefresh={loadAll}
          />
        )}

        {activeTab === 'watchlist' && (
          <WatchlistPanel
            watchlist={watchlist}
            alerts={alerts}
            defaultOriginCode={homeAirportCode}
            onRefresh={loadAll}
          />
        )}

        {activeTab === 'sources' && (
          <SourcesPanel
            scheduler={scheduler}
            scrapeLogs={scrapeLogs}
            onRefresh={loadAll}
            onScanNow={handleScanNow}
            scanning={scanning}
          />
        )}
      </main>

      <DealModal deal={selectedDeal} onClose={() => setSelectedDeal(null)} />
    </div>
  );
}
