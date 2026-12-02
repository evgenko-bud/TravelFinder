import { NextRequest, NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';
import { evaluateWatchlistAlerts } from '@/lib/scoring';
import type { WatchlistRule } from '@/types/travel';

export async function GET() {
  const store = await readStore();
  return NextResponse.json({ watchlist: store.watchlist });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Partial<WatchlistRule>;
  const originCode = (body.originCode ?? 'ANY').trim().toUpperCase() || 'ANY';
  const destinationCode = (body.destinationCode ?? 'ANY').trim().toUpperCase() || 'ANY';
  const maxPrice = Number(body.maxPrice ?? 500);
  const minDiscountPercent = Number(body.minDiscountPercent ?? 20);
  const dealType = body.dealType === 'flight' || body.dealType === 'bundle' ? body.dealType : 'all';

  const rule: WatchlistRule = {
    id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name:
      (body.name ?? '').trim() ||
      `${originCode} → ${destinationCode} (${dealType}) ≤ $${maxPrice}`,
    originCode,
    destinationCode,
    dealType,
    maxPrice: Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : 500,
    minDiscountPercent:
      Number.isFinite(minDiscountPercent) && minDiscountPercent >= 0 ? minDiscountPercent : 0,
    enabled: true,
    createdAt: new Date().toISOString(),
  };

  const store = await readStore();
  const nextRules = [rule, ...store.watchlist];
  const { newAlerts, updatedRules } = evaluateWatchlistAlerts(
    store.deals,
    nextRules,
    store.alerts
  );

  store.watchlist = updatedRules;
  store.alerts = [...newAlerts, ...store.alerts].slice(0, 50);
  await writeStore(store);

  return NextResponse.json({ rule, newAlertsCount: newAlerts.length }, { status: 201 });
}
