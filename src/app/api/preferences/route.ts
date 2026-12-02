import { NextRequest, NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';
import { isValidOriginCode } from '@/lib/airports';

export async function GET() {
  const store = await readStore();
  return NextResponse.json({ preferences: store.preferences });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    homeAirportCode?: string;
    onlyLocalDeals?: boolean;
  };

  const store = await readStore();
  const rawCode = (body.homeAirportCode ?? store.preferences.homeAirportCode)
    .trim()
    .toUpperCase();

  const homeAirportCode = isValidOriginCode(rawCode)
    ? rawCode
    : store.preferences.homeAirportCode;

  const onlyLocalDeals =
    typeof body.onlyLocalDeals === 'boolean'
      ? body.onlyLocalDeals && homeAirportCode !== 'ALL'
      : store.preferences.onlyLocalDeals && homeAirportCode !== 'ALL';

  store.preferences = {
    homeAirportCode,
    onlyLocalDeals,
  };

  await writeStore(store);
  return NextResponse.json({ preferences: store.preferences });
}
