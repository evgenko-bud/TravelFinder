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
  const body = (await req.json()) as { enabled?: boolean; intervalMinutes?: number };
  const store = await readStore();
  const enabled = typeof body.enabled === 'boolean' ? body.enabled : store.scheduler.enabled;
  const intervalMinutes =
    typeof body.intervalMinutes === 'number'
      ? body.intervalMinutes
      : store.scheduler.intervalMinutes;

  const scheduler = await configureScheduler(enabled, intervalMinutes);
  return NextResponse.json({ scheduler });
}
