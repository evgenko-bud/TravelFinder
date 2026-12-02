import { NextRequest, NextResponse } from 'next/server';
import { readStore } from '@/lib/storage';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') ?? 'all';
  const origin = (searchParams.get('origin') ?? 'ALL').toUpperCase();
  const destination = (searchParams.get('destination') ?? '').trim().toUpperCase();
  const source = searchParams.get('source') ?? 'all';
  const maxPrice = Number(searchParams.get('maxPrice') ?? '0');
  const minScore = Number(searchParams.get('minScore') ?? '0');
  const usOnly = searchParams.get('usOnly') === 'true';
  const q = (searchParams.get('q') ?? '').trim().toLowerCase();
  const sort = searchParams.get('sort') ?? 'score';

  const store = await readStore();
  let deals = [...store.deals];

  if (type === 'flight' || type === 'bundle') {
    deals = deals.filter((d) => d.dealType === type);
  }
  if (usOnly) {
    deals = deals.filter((d) => d.region !== 'US Outbound');
  }
  if (origin && origin !== 'ALL') {
    deals = deals.filter((d) => d.originCode.toUpperCase() === origin);
  }
  if (destination) {
    deals = deals.filter(
      (d) =>
        d.destinationCode.toUpperCase().includes(destination) ||
        d.destinationCity.toUpperCase().includes(destination)
    );
  }
  if (source && source !== 'all') {
    deals = deals.filter((d) => d.source === source);
  }
  if (maxPrice > 0) {
    deals = deals.filter((d) => d.price <= maxPrice);
  }
  if (minScore > 0) {
    deals = deals.filter((d) => d.dealScore >= minScore);
  }
  if (q) {
    deals = deals.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.originCity.toLowerCase().includes(q) ||
        d.destinationCity.toLowerCase().includes(q) ||
        d.originCode.toLowerCase().includes(q) ||
        d.destinationCode.toLowerCase().includes(q) ||
        (d.hotelName ?? '').toLowerCase().includes(q)
    );
  }

  deals.sort((a, b) => {
    if (sort === 'price') return a.price - b.price;
    if (sort === 'discount') return b.discountPercent - a.discountPercent;
    if (sort === 'newest') return b.fetchedAt.localeCompare(a.fetchedAt);
    return b.dealScore - a.dealScore;
  });

  return NextResponse.json({
    deals,
    total: deals.length,
    unreadAlerts: store.alerts.filter((a) => !a.read).length,
    scheduler: store.scheduler,
    preferences: store.preferences,
    lastRun: store.scrapeLogs[0] ?? null,
  });
}
