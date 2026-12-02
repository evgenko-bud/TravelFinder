import fs from 'node:fs/promises';
import path from 'node:path';
import { INITIAL_ALERTS, INITIAL_SAMPLE_DEALS, INITIAL_WATCHLIST } from './sampleData';
import type { StoreData } from '@/types/travel';

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function getDefaultStore(): StoreData {
  return {
    deals: INITIAL_SAMPLE_DEALS,
    watchlist: INITIAL_WATCHLIST,
    alerts: INITIAL_ALERTS,
    trackedTrips: [],
    scrapeLogs: [],
    scheduler: {
      enabled: false,
      intervalMinutes: 30,
      apiIntervalHours: 6,
    },
    preferences: {
      homeAirportCode: 'ALL',
      onlyLocalDeals: false,
    },
  };
}

export async function readStore(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as StoreData;
    const existingDeals = parsed.deals ?? INITIAL_SAMPLE_DEALS;
    const existingIds = new Set(existingDeals.map((d) => d.id));
    const missingSeedDeals = INITIAL_SAMPLE_DEALS.filter((d) => !existingIds.has(d.id));
    const mergedDeals =
      missingSeedDeals.length > 0 ? [...existingDeals, ...missingSeedDeals] : existingDeals;

    const store: StoreData = {
      deals: mergedDeals,
      watchlist: parsed.watchlist ?? INITIAL_WATCHLIST,
      alerts: parsed.alerts ?? [],
      trackedTrips: parsed.trackedTrips ?? [],
      scrapeLogs: parsed.scrapeLogs ?? [],
      scheduler: {
        enabled: parsed.scheduler?.enabled ?? false,
        intervalMinutes: parsed.scheduler?.intervalMinutes ?? 30,
        apiIntervalHours: parsed.scheduler?.apiIntervalHours ?? 6,
        lastRunAt: parsed.scheduler?.lastRunAt,
        lastApiRunAt: parsed.scheduler?.lastApiRunAt,
        nextRunAt: parsed.scheduler?.nextRunAt,
      },
      preferences: parsed.preferences ?? {
        homeAirportCode: 'ALL',
        onlyLocalDeals: false,
      },
    };

    if (missingSeedDeals.length > 0) {
      await writeStore(store);
    }

    return store;
  } catch {
    const initial = getDefaultStore();
    await writeStore(initial);
    return initial;
  }
}

export async function writeStore(data: StoreData): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tmpPath, STORE_PATH);
}
