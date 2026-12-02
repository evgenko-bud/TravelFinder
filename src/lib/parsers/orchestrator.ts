import { readStore, writeStore } from '@/lib/storage';
import { evaluateWatchlistAlerts } from '@/lib/scoring';
import { expandOriginCodes } from '@/lib/airports';
import { INITIAL_SAMPLE_DEALS } from '@/lib/sampleData';
import { expediaProvider } from './expediaAdapter';
import { bookingProvider } from './bookingAdapter';
import { secretFlyingProvider, theFlightDealProvider } from './rssDeals';
import { fetchAmadeusDeals } from './amadeusProvider';
import type { DealProvider } from './types';
import type { ProviderStatus, ScrapeRunLog, TravelDeal } from '@/types/travel';

const curatedSampleProvider: DealProvider = {
  id: 'sample',
  label: 'US Curated Feed',
  async fetchDeals() {
    const deals = INITIAL_SAMPLE_DEALS.filter((d) => d.source === 'sample').map((d) => ({
      ...d,
      fetchedAt: new Date().toISOString(),
    }));
    return {
      status: {
        source: 'sample',
        label: 'US Curated Feed',
        status: 'ok',
        dealsFound: deals.length,
        message: `Loaded ${deals.length} curated US deals`,
        durationMs: 4,
      },
      deals,
    };
  },
};

const ALL_PROVIDERS: DealProvider[] = [
  theFlightDealProvider,
  secretFlyingProvider,
  expediaProvider,
  bookingProvider,
  curatedSampleProvider,
];

export type ScanMode = 'auto' | 'force' | 'skip';

export async function runDealScan(options?: { mode?: ScanMode }): Promise<{
  log: ScrapeRunLog;
  totalDeals: number;
  newAlertsCount: number;
  apiExecuted: boolean;
}> {
  const startedAt = new Date().toISOString();
  const store = await readStore();
  const homeAirport = store.preferences?.homeAirportCode ?? 'ALL';
  const mode: ScanMode = options?.mode ?? 'auto';

  const apiIntervalHours = store.scheduler?.apiIntervalHours ?? 6;
  const lastApiMs = store.scheduler?.lastApiRunAt
    ? new Date(store.scheduler.lastApiRunAt).getTime()
    : 0;
  const elapsedHours = lastApiMs ? (Date.now() - lastApiMs) / 3_600_000 : Infinity;

  const shouldRunApi =
    mode === 'force'
      ? true
      : mode === 'skip'
        ? false
        : apiIntervalHours > 0 && elapsedHours >= apiIntervalHours;

  const amadeusProvider: DealProvider = {
    id: 'amadeus',
    label: 'Amadeus Live API',
    requiresApi: true,
    fetchDeals: async () => {
      if (!shouldRunApi) {
        const remainingMin =
          apiIntervalHours === 0
            ? null
            : Math.max(1, Math.round((apiIntervalHours - elapsedHours) * 60));
        return {
          status: {
            source: 'amadeus',
            label: 'Amadeus Live API',
            status: 'fallback',
            dealsFound: 0,
            message:
              apiIntervalHours === 0
                ? 'API refresh set to Manual Only (click Force API Scan to run).'
                : `API cooldown active (next auto-refresh in ~${remainingMin}m).`,
            durationMs: 0,
          },
          deals: [],
        };
      }
      return fetchAmadeusDeals(homeAirport);
    },
  };

  const providers = [...ALL_PROVIDERS, amadeusProvider];
  const results = await Promise.allSettled(
    providers.map((p) => p.fetchDeals({ allowApi: shouldRunApi }))
  );

  const providerStatuses: ProviderStatus[] = [];
  const fetchedDeals: TravelDeal[] = [];

  for (let i = 0; i < results.length; i++) {
    const res = results[i];
    const provider = providers[i];
    if (res.status === 'fulfilled') {
      providerStatuses.push(res.value.status);
      fetchedDeals.push(...res.value.deals);
    } else {
      providerStatuses.push({
        source: provider.id,
        label: provider.label,
        status: 'error',
        dealsFound: 0,
        message: res.reason instanceof Error ? res.reason.message : 'Unknown error',
        durationMs: 0,
      });
    }
  }

  // Merge fetched deals with existing store deals by ID, preserving price history
  const existingMap = new Map(store.deals.map((d) => [d.id, d]));
  let newDealsCount = 0;

  for (const deal of fetchedDeals) {
    const prev = existingMap.get(deal.id);
    if (!prev) {
      newDealsCount++;
      existingMap.set(deal.id, deal);
    } else {
      const mergedHistory = [...prev.priceHistory];
      const lastPoint = mergedHistory[mergedHistory.length - 1];
      if (!lastPoint || lastPoint.price !== deal.price) {
        mergedHistory.push({ date: 'Just now', price: deal.price });
      }
      existingMap.set(deal.id, {
        ...deal,
        priceHistory: mergedHistory.slice(-10),
      });
    }
  }

  const mergedDeals = Array.from(existingMap.values()).sort((a, b) => b.dealScore - a.dealScore);

  const { newAlerts, updatedRules } = evaluateWatchlistAlerts(
    mergedDeals,
    store.watchlist,
    store.alerts
  );

  // Evaluate pinned TrackedTrips for price drops
  const nowIso = new Date().toISOString();
  const tripAlerts = [] as typeof newAlerts;
  const updatedTrips = (store.trackedTrips ?? []).map((trip) => {
    const allowedOrigins = expandOriginCodes(trip.originCode);
    const matching = mergedDeals
      .filter(
        (d) =>
          allowedOrigins.includes(d.originCode.toUpperCase()) &&
          d.destinationCode.toUpperCase() === trip.destinationCode.toUpperCase() &&
          d.dealType === trip.dealType
      )
      .sort((a, b) => a.price - b.price);

    const best = matching[0];
    if (!best) return { ...trip, lastCheckedAt: nowIso };

    const prevLowest = trip.lowestPrice ?? best.price;
    const hitTarget = trip.targetPrice !== undefined && best.price <= trip.targetPrice;
    const hitNewLow = trip.lowestPrice !== undefined && best.price < trip.lowestPrice;

    if (hitTarget || hitNewLow) {
      tripAlerts.push({
        id: `alert-trip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ruleId: trip.id,
        ruleName: `Tracked Trip: ${trip.name}`,
        dealId: best.id,
        dealTitle: best.title,
        originCode: best.originCode,
        destinationCode: best.destinationCode,
        dealType: best.dealType,
        price: best.price,
        discountPercent: best.discountPercent,
        sourceLabel: best.sourceLabel,
        createdAt: nowIso,
        read: false,
      });
    }

    const nextHistory = [...trip.priceHistory];
    const lastPt = nextHistory[nextHistory.length - 1];
    if (!lastPt || lastPt.price !== best.price) {
      nextHistory.push({ date: nowIso.slice(5, 10), price: best.price });
    }

    return {
      ...trip,
      lastPrice: best.price,
      lowestPrice: Math.min(prevLowest, best.price),
      lastCheckedAt: nowIso,
      priceHistory: nextHistory.slice(-12),
    };
  });

  const allNewAlerts = [...tripAlerts, ...newAlerts];

  const hasErrors = providerStatuses.some((p) => p.status === 'error');
  const allOk = providerStatuses.every((p) => p.status === 'ok');

  const log: ScrapeRunLog = {
    id: `run-${Date.now()}`,
    startedAt,
    finishedAt: new Date().toISOString(),
    dealsFound: fetchedDeals.length,
    newDeals: newDealsCount,
    alertsTriggered: allNewAlerts.length,
    status: hasErrors ? 'error' : allOk ? 'success' : 'partial',
    providers: providerStatuses,
  };

  store.deals = mergedDeals;
  store.watchlist = updatedRules;
  store.trackedTrips = updatedTrips;
  store.alerts = [...allNewAlerts, ...store.alerts].slice(0, 50);
  store.scrapeLogs = [log, ...store.scrapeLogs].slice(0, 20);
  store.scheduler.lastRunAt = log.finishedAt;
  if (shouldRunApi) {
    store.scheduler.lastApiRunAt = log.finishedAt;
  }
  if (store.scheduler.enabled) {
    store.scheduler.nextRunAt = new Date(
      Date.now() + store.scheduler.intervalMinutes * 60_000
    ).toISOString();
  }

  await writeStore(store);

  return {
    log,
    totalDeals: mergedDeals.length,
    newAlertsCount: allNewAlerts.length,
    apiExecuted: shouldRunApi,
  };
}
