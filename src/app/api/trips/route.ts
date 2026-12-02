import { NextRequest, NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';
import { expandOriginCodes } from '@/lib/airports';
import { fetchSerpApiFlights } from '@/lib/parsers/serpapiProvider';
import type { TrackedTrip } from '@/types/travel';

export async function GET() {
  const store = await readStore();
  return NextResponse.json({ trackedTrips: store.trackedTrips });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Partial<TrackedTrip>;
  const originCode = (body.originCode ?? 'ORD').trim().toUpperCase();
  const destinationCode = (body.destinationCode ?? 'MIA').trim().toUpperCase();
  const departDate = body.departDate ?? new Date(Date.now() + 21 * 86400_000).toISOString().slice(0, 10);
  const returnDate = body.returnDate ?? new Date(Date.now() + 25 * 86400_000).toISOString().slice(0, 10);
  const dealType = body.dealType === 'bundle' ? 'bundle' : 'flight';
  const targetPrice = body.targetPrice ? Number(body.targetPrice) : undefined;

  const store = await readStore();
  const allowedOrigins = expandOriginCodes(originCode);

  let matchingDeals = store.deals.filter(
    (d) =>
      allowedOrigins.includes(d.originCode.toUpperCase()) &&
      d.destinationCode.toUpperCase() === destinationCode &&
      d.dealType === dealType
  );

  if (matchingDeals.length === 0 && process.env.SERPAPI_KEY) {
    const live = await fetchSerpApiFlights(allowedOrigins[0], destinationCode);
    matchingDeals = live.deals;
  }

  matchingDeals.sort((a, b) => a.price - b.price);
  const bestPrice = matchingDeals[0]?.price;

  const now = new Date().toISOString();
  const trip: TrackedTrip = {
    id: `trip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: (body.name ?? '').trim() || `${originCode} → ${destinationCode} (${departDate})`,
    originCode,
    destinationCode,
    departDate,
    returnDate,
    dealType,
    targetPrice: targetPrice && targetPrice > 0 ? targetPrice : undefined,
    lastPrice: bestPrice,
    lowestPrice: bestPrice,
    priceHistory: bestPrice ? [{ date: 'Initial', price: bestPrice }] : [],
    createdAt: now,
    lastCheckedAt: bestPrice ? now : undefined,
  };

  store.trackedTrips = [trip, ...store.trackedTrips];
  await writeStore(store);

  return NextResponse.json({ trip }, { status: 201 });
}
