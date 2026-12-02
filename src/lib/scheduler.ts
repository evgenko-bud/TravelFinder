import { runDealScan } from './parsers/orchestrator';
import { readStore, writeStore } from './storage';
import type { SchedulerConfig } from '@/types/travel';

const globalForScheduler = globalThis as unknown as {
  __travelFinderTimer?: ReturnType<typeof setInterval>;
};

export async function configureScheduler(
  enabled: boolean,
  intervalMinutes: number,
  apiIntervalHours?: number
): Promise<SchedulerConfig> {
  if (globalForScheduler.__travelFinderTimer) {
    clearInterval(globalForScheduler.__travelFinderTimer);
    globalForScheduler.__travelFinderTimer = undefined;
  }

  const safeInterval = Math.max(5, Math.min(1440, Math.round(intervalMinutes)));
  const store = await readStore();
  const safeApiHours =
    typeof apiIntervalHours === 'number'
      ? Math.max(0, Math.min(24, Math.round(apiIntervalHours)))
      : store.scheduler.apiIntervalHours ?? 6;

  const nextRunAt = enabled
    ? new Date(Date.now() + safeInterval * 60_000).toISOString()
    : undefined;

  store.scheduler = {
    ...store.scheduler,
    enabled,
    intervalMinutes: safeInterval,
    apiIntervalHours: safeApiHours,
    nextRunAt,
  };
  await writeStore(store);

  if (enabled) {
    globalForScheduler.__travelFinderTimer = setInterval(() => {
      void runDealScan({ mode: 'auto' }).catch((err) => {
        console.error('[TravelFinder Scheduler] Scan failed:', err);
      });
    }, safeInterval * 60_000);
  }

  return store.scheduler;
}
