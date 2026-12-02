import { NextRequest, NextResponse } from 'next/server';
import { readStore } from '@/lib/storage';
import { configureScheduler } from '@/lib/scheduler';

export async function GET() {
  const store = await readStore();
  return NextResponse.json({
    scheduler: store.scheduler,
    scrapeLogs: store.scrapeLogs,
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    enabled?: boolean;
    intervalMinutes?: number;
    apiIntervalHours?: number;
  };
  const store = await readStore();
  const enabled = typeof body.enabled === 'boolean' ? body.enabled : store.scheduler.enabled;
  const intervalMinutes =
    typeof body.intervalMinutes === 'number'
      ? body.intervalMinutes
      : store.scheduler.intervalMinutes;
  const apiIntervalHours =
    typeof body.apiIntervalHours === 'number'
      ? body.apiIntervalHours
      : store.scheduler.apiIntervalHours;

  const scheduler = await configureScheduler(enabled, intervalMinutes, apiIntervalHours);
  return NextResponse.json({ scheduler });
}
