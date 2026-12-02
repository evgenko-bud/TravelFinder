import { readStore, writeStore } from '@/lib/storage';
import { evaluateWatchlistAlerts } from '@/lib/scoring';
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

export async function runDealScan(): Promise<{
  log: ScrapeRunLog;
  totalDeals: number;
  newAlertsCount: number;
}> {
  const startedAt = new Date().toISOString();
  const store = await readStore();
  const homeAirport = store.preferences?.homeAirportCode ?? 'ALL';

  const amadeusProvider: DealProvider = {
    id: 'amadeus',
    label: 'Amadeus Live API',
    fetchDeals: () => fetchAmadeusDeals(homeAirport),
  };

  const providers = [...ALL_PROVIDERS, amadeusProvider];
  const results = await Promise.allSettled(providers.map((p) => p.fetchDeals()));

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

  const hasErrors = providerStatuses.some((p) => p.status === 'error');
  const allOk = providerStatuses.every((p) => p.status === 'ok');

  const log: ScrapeRunLog = {
    id: `run-${Date.now()}`,
    startedAt,
    finishedAt: new Date().toISOString(),
    dealsFound: fetchedDeals.length,
    newDeals: newDealsCount,
    alertsTriggered: newAlerts.length,
    status: hasErrors ? 'error' : allOk ? 'success' : 'partial',
    providers: providerStatuses,
  };

  store.deals = mergedDeals;
  store.watchlist = updatedRules;
  store.alerts = [...newAlerts, ...store.alerts].slice(0, 50);
  store.scrapeLogs = [log, ...store.scrapeLogs].slice(0, 20);
  store.scheduler.lastRunAt = log.finishedAt;
  if (store.scheduler.enabled) {
    store.scheduler.nextRunAt = new Date(
      Date.now() + store.scheduler.intervalMinutes * 60_000
    ).toISOString();
  }

  await writeStore(store);

  return {
    log,
    totalDeals: mergedDeals.length,
    newAlertsCount: newAlerts.length,
  };
}
