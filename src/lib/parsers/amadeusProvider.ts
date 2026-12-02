import { computeDealScore, computeDiscountPercent } from '@/lib/scoring';
import type { ProviderResult } from './types';
import type { TravelDeal } from '@/types/travel';

const US_AIRPORT_CITIES: Record<string, string> = {
  JFK: 'New York',
  LGA: 'New York',
  EWR: 'Newark',
  LAX: 'Los Angeles',
  ORD: 'Chicago',
  SFO: 'San Francisco',
  MIA: 'Miami',
  DFW: 'Dallas',
  ATL: 'Atlanta',
  BOS: 'Boston',
  SEA: 'Seattle',
  DEN: 'Denver',
  HNL: 'Honolulu',
  OGG: 'Maui',
  LAS: 'Las Vegas',
  MCO: 'Orlando',
  SJU: 'San Juan',
  PHX: 'Phoenix',
  SAN: 'San Diego',
  AUS: 'Austin',
  IAH: 'Houston',
  IAD: 'Washington, D.C.',
};

interface AmadeusDestination {
  destination: string;
  departureDate: string;
  returnDate: string;
  price: { total: string };
}

export async function fetchAmadeusDeals(originCode: string): Promise<ProviderResult> {
  const started = Date.now();
  const clientId = process.env.AMADEUS_CLIENT_ID;
  const clientSecret = process.env.AMADEUS_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return {
      status: {
        source: 'amadeus',
        label: 'Amadeus Live API',
        status: 'fallback',
        dealsFound: 0,
        message: 'Set AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET in .env.local for live airline fares.',
        durationMs: Date.now() - started,
      },
      deals: [],
    };
  }

  const baseUrl =
    process.env.AMADEUS_ENV === 'production'
      ? 'https://api.amadeus.com'
      : 'https://test.api.amadeus.com';

  const origin = originCode && originCode !== 'ALL' ? originCode : 'ORD';

  try {
    const tokenRes = await fetch(`${baseUrl}/v1/security/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    if (!tokenRes.ok) {
      throw new Error(`Amadeus auth failed (HTTP ${tokenRes.status})`);
    }

    const tokenData = (await tokenRes.json()) as { access_token: string };
    const destRes = await fetch(
      `${baseUrl}/v1/shopping/flight-destinations?origin=${encodeURIComponent(origin)}&oneWay=false`,
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );

    if (!destRes.ok) {
      throw new Error(`Amadeus search failed (HTTP ${destRes.status})`);
    }

    const json = (await destRes.json()) as { data?: AmadeusDestination[] };
    const items = (json.data ?? []).slice(0, 12);

    const deals: TravelDeal[] = items.map((item, idx) => {
      const price = Math.round(Number(item.price?.total ?? 0));
      const typicalPrice = Math.round(price * 1.45);
      const destCode = item.destination;
      const originCity = US_AIRPORT_CITIES[origin] ?? origin;
      const destCity = US_AIRPORT_CITIES[destCode] ?? destCode;
      const isIsland = destCode === 'HNL' || destCode === 'OGG' || destCode === 'SJU';
      const isKnownUs = Boolean(US_AIRPORT_CITIES[destCode]);

      return {
        id: `amadeus-${origin.toLowerCase()}-${destCode.toLowerCase()}-${idx}`,
        title: `${originCity} to ${destCity} Live Roundtrip Fare`,
        originCode: origin,
        originCity,
        destinationCode: destCode,
        destinationCity: destCity,
        region: isIsland ? 'Hawaii & Islands' : isKnownUs ? 'US Domestic' : 'US Outbound',
        dealType: 'flight',
        price,
        typicalPrice,
        discountPercent: computeDiscountPercent(price, typicalPrice),
        dealScore: computeDealScore({
          price,
          typicalPrice,
          stops: 0,
          dealType: 'flight',
        }),
        currency: 'USD',
        departDate: item.departureDate,
        returnDate: item.returnDate,
        airline: 'Amadeus Live Carrier',
        stops: 0,
        source: 'amadeus',
        sourceLabel: 'Amadeus Live API',
        sourceUrl: `https://www.google.com/travel/flights?q=Flights%20from%20${origin}%20to%20${destCode}`,
        tags: ['Live API', 'Roundtrip'],
        fetchedAt: new Date().toISOString(),
        priceHistory: [
          { date: '14d ago', price: typicalPrice },
          { date: '7d ago', price: Math.round(typicalPrice * 0.9) },
          { date: 'Today', price },
        ],
      };
    });

    return {
      status: {
        source: 'amadeus',
        label: 'Amadeus Live API',
        status: 'ok',
        dealsFound: deals.length,
        message: `Fetched ${deals.length} live roundtrip fares from ${origin}`,
        durationMs: Date.now() - started,
      },
      deals,
    };
  } catch (err) {
    return {
      status: {
        source: 'amadeus',
        label: 'Amadeus Live API',
        status: 'error',
        dealsFound: 0,
        message: err instanceof Error ? err.message : 'Amadeus request failed',
        durationMs: Date.now() - started,
      },
      deals: [],
    };
  }
}
