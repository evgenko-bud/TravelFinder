import { NextRequest, NextResponse } from 'next/server';
import { readStore } from '@/lib/storage';
import { expandOriginCodes } from '@/lib/airports';
import { buildBookingLinks } from '@/lib/deepLinks';
import { fetchSerpApiFlights } from '@/lib/parsers/serpapiProvider';

interface HotelTier {
  name: string;
  stars: number;
  nightlyRate: number;
}

const CITY_HOTEL_TIERS: Record<string, HotelTier[]> = {
  MIA: [
    { name: 'CitizenM Miami Brickell', stars: 4, nightlyRate: 145 },
    { name: 'Loews Miami Beach Hotel', stars: 4, nightlyRate: 215 },
    { name: '1 Hotel South Beach', stars: 5, nightlyRate: 390 },
  ],
  HNL: [
    { name: 'Waikiki Beachcomber by Outrigger', stars: 4, nightlyRate: 185 },
    { name: 'Alohilani Resort Waikiki Beach', stars: 4, nightlyRate: 230 },
    { name: 'Halekulani Waikiki', stars: 5, nightlyRate: 440 },
  ],
  LAS: [
    { name: 'MGM Grand Hotel & Casino', stars: 4, nightlyRate: 95 },
    { name: 'ARIA Resort & Casino', stars: 4, nightlyRate: 135 },
    { name: 'Wynn Las Vegas', stars: 5, nightlyRate: 265 },
  ],
  JFK: [
    { name: 'Arlo Midtown', stars: 4, nightlyRate: 175 },
    { name: 'Moxy NYC Times Square', stars: 4, nightlyRate: 195 },
    { name: 'The Plaza New York', stars: 5, nightlyRate: 480 },
  ],
  LAX: [
    { name: 'CitizenM Los Angeles Downtown', stars: 4, nightlyRate: 155 },
    { name: 'Shore Hotel Santa Monica', stars: 4, nightlyRate: 225 },
    { name: 'Fairmont Miramar Hotel', stars: 5, nightlyRate: 360 },
  ],
  MCO: [
    { name: 'Signia by Hilton Orlando Bonnet Creek', stars: 4, nightlyRate: 140 },
    { name: 'Walt Disney World Swan', stars: 4, nightlyRate: 195 },
    { name: 'Four Seasons Resort Orlando', stars: 5, nightlyRate: 450 },
  ],
  SAN: [
    { name: 'Pendry San Diego', stars: 4, nightlyRate: 195 },
    { name: 'Hotel del Coronado', stars: 4, nightlyRate: 285 },
    { name: 'Fairmont Grand Del Mar', stars: 5, nightlyRate: 420 },
  ],
  CUN: [
    { name: 'Riu Palace Peninsula All-Inclusive', stars: 4, nightlyRate: 165 },
    { name: 'Hyatt Ziva Cancun All-Inclusive', stars: 5, nightlyRate: 260 },
    { name: 'Grand Velas Riviera Maya', stars: 5, nightlyRate: 490 },
  ],
  SJU: [
    { name: 'La Concha Renaissance San Juan', stars: 4, nightlyRate: 185 },
    { name: 'Condado Vanderbilt Hotel', stars: 5, nightlyRate: 310 },
  ],
  MSY: [
    { name: 'Hotel Monteleone French Quarter', stars: 4, nightlyRate: 165 },
    { name: 'The Ritz-Carlton New Orleans', stars: 5, nightlyRate: 295 },
  ],
  BNA: [
    { name: 'Bobby Hotel Downtown Nashville', stars: 4, nightlyRate: 180 },
    { name: 'The Joseph Nashville', stars: 5, nightlyRate: 320 },
  ],
};

function getNights(departDate: string, returnDate: string): number {
  const d1 = new Date(`${departDate}T12:00:00Z`).getTime();
  const d2 = new Date(`${returnDate}T12:00:00Z`).getTime();
  if (Number.isNaN(d1) || Number.isNaN(d2) || d2 <= d1) return 4;
  return Math.max(1, Math.min(21, Math.round((d2 - d1) / 86400_000)));
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    originCode?: string;
    destinationCode?: string;
    departDate?: string;
    returnDate?: string;
    hotelStars?: number;
  };

  const originCode = (body.originCode ?? 'ORD').trim().toUpperCase();
  const rawDestCode = (body.destinationCode ?? 'MIA').trim().toUpperCase();
  const allowedDestinations = expandOriginCodes(rawDestCode);
  const destinationCode = allowedDestinations[0];
  const departDate = body.departDate ?? '2027-01-16';
  const returnDate = body.returnDate ?? '2027-01-20';
  const hotelStars = Number(body.hotelStars ?? 4);
  const nights = getNights(departDate, returnDate);

  const store = await readStore();
  const allowedOrigins = expandOriginCodes(originCode);

  let flightCandidates = store.deals
    .filter(
      (d) =>
        d.dealType === 'flight' &&
        allowedOrigins.includes(d.originCode.toUpperCase()) &&
        allowedDestinations.includes(d.destinationCode.toUpperCase())
    )
    .sort((a, b) => a.price - b.price);

  let dataSource = 'Cached US Fares';
  if (flightCandidates.length === 0 && process.env.SERPAPI_KEY) {
    const live = await fetchSerpApiFlights(allowedOrigins[0], destinationCode);
    if (live.deals.length > 0) {
      flightCandidates = live.deals.sort((a, b) => a.price - b.price);
      dataSource = 'Live SerpAPI Google Flights';
    }
  }

  const bestFlight = flightCandidates[0];
  const flightPrice = bestFlight?.price ?? 229;
  const airline = bestFlight?.airline ?? 'Major US Carrier';
  const actualOrigin = bestFlight?.originCode ?? allowedOrigins[0];

  const tiers = CITY_HOTEL_TIERS[destinationCode] ?? [
    { name: `${destinationCode} Downtown Boutique Hotel`, stars: 3, nightlyRate: 120 },
    { name: `${destinationCode} Grand Central Resort`, stars: 4, nightlyRate: 175 },
    { name: `${destinationCode} Luxury Collection Hotel`, stars: 5, nightlyRate: 320 },
  ];

  const bundles = tiers
    .filter((t) => (hotelStars ? t.stars >= hotelStars : true))
    .map((hotel) => {
      const hotelSeparate = hotel.nightlyRate * nights;
      const separateTotal = flightPrice + hotelSeparate;
      const bundleDiscount = 0.16; // typical 16% package savings
      const bundlePrice = Math.round(separateTotal * (1 - bundleDiscount));
      const savings = separateTotal - bundlePrice;
      const links = buildBookingLinks({
        originCode: actualOrigin,
        destinationCode,
        departDate,
        returnDate,
        dealType: 'bundle',
      });

      return {
        id: `built-${actualOrigin}-${destinationCode}-${hotel.stars}`,
        originCode: actualOrigin,
        destinationCode,
        departDate,
        returnDate,
        nights,
        airline,
        flightPrice,
        hotelName: hotel.name,
        hotelStars: hotel.stars,
        hotelNightlyRate: hotel.nightlyRate,
        hotelSeparate,
        separateTotal,
        bundlePrice,
        savings,
        savingsPercent: Math.round((savings / separateTotal) * 100),
        dataSource,
        links,
      };
    });

  return NextResponse.json({ bundles });
}
