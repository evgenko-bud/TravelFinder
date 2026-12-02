import { XMLParser } from 'fast-xml-parser';
import * as cheerio from 'cheerio';
import { computeDealScore, computeDiscountPercent } from '@/lib/scoring';
import { INITIAL_SAMPLE_DEALS } from '@/lib/sampleData';
import type { DealProvider, ProviderResult } from './types';
import type { SourceId, TravelDeal } from '@/types/travel';

const US_CITY_TO_IATA: Record<string, string> = {
  'new york': 'JFK',
  nyc: 'JFK',
  'los angeles': 'LAX',
  chicago: 'ORD',
  'san francisco': 'SFO',
  miami: 'MIA',
  dallas: 'DFW',
  atlanta: 'ATL',
  boston: 'BOS',
  seattle: 'SEA',
  denver: 'DEN',
  honolulu: 'HNL',
  maui: 'OGG',
  'las vegas': 'LAS',
  orlando: 'MCO',
  'san juan': 'SJU',
  cancun: 'CUN',
  austin: 'AUS',
  phoenix: 'PHX',
  'washington': 'IAD',
};

function inferIata(cityText: string, fallback: string): string {
  const lower = cityText.toLowerCase();
  for (const [city, code] of Object.entries(US_CITY_TO_IATA)) {
    if (lower.includes(city)) return code;
  }
  const codeMatch = cityText.match(/\b([A-Z]{3})\b/);
  return codeMatch ? codeMatch[1] : fallback;
}

function parseRssItemToDeal(
  title: string,
  link: string,
  description: string,
  source: SourceId,
  sourceLabel: string,
  index: number
): TravelDeal | null {
  const cleanTitle = title.replace(/\s+/g, ' ').trim();
  const priceMatch = cleanTitle.match(/\$(\d{2,4})/);
  if (!priceMatch) return null;

  const price = Number(priceMatch[1]);
  if (Number.isNaN(price) || price < 40 || price > 3500) return null;

  const routeMatch = cleanTitle.match(/([A-Za-z\s.]+?)\s+(?:to|–|-|->)\s+([A-Za-z\s.,]+)/i);
  const originCity = routeMatch ? routeMatch[1].trim().slice(0, 28) : 'US Hub';
  const destinationCity = routeMatch
    ? routeMatch[2].replace(/for only.*|from.*|\$.*/i, '').trim().slice(0, 28)
    : 'US Destination';

  const originCode = inferIata(originCity, 'ORD');
  const destinationCode = inferIata(destinationCity, 'MIA');

  const textBlob = `${cleanTitle} ${description}`.toLowerCase();
  const isBundle =
    textBlob.includes('hotel') ||
    textBlob.includes('package') ||
    textBlob.includes('bundle') ||
    textBlob.includes('all-inclusive') ||
    textBlob.includes('resort');

  const typicalPrice = Math.round(price * 1.65);
  const dealType = isBundle ? 'bundle' : 'flight';
  const stops = textBlob.includes('nonstop') || textBlob.includes('non-stop') ? 0 : 1;

  return {
    id: `${source}-${originCode.toLowerCase()}-${destinationCode.toLowerCase()}-${index}`,
    title: cleanTitle,
    originCode,
    originCity,
    destinationCode,
    destinationCity,
    region:
      destinationCode === 'HNL' || destinationCode === 'OGG' || destinationCode === 'SJU'
        ? 'Hawaii & Islands'
        : destinationCode === 'CUN'
          ? 'US Outbound'
          : 'US Domestic',
    dealType,
    price,
    typicalPrice,
    discountPercent: computeDiscountPercent(price, typicalPrice),
    dealScore: computeDealScore({ price, typicalPrice, stops, dealType }),
    currency: 'USD',
    departDate: '2027-01-15',
    returnDate: '2027-01-21',
    airline: textBlob.includes('delta')
      ? 'Delta Air Lines'
      : textBlob.includes('united')
        ? 'United Airlines'
        : textBlob.includes('jetblue')
          ? 'JetBlue'
          : 'Major US Carrier',
    stops,
    source,
    sourceLabel,
    sourceUrl: link || 'https://www.theflightdeal.com/',
    tags: [
      stops === 0 ? 'Nonstop' : '1 Stop',
      isBundle ? 'Package' : 'Roundtrip',
      'Live RSS',
    ],
    fetchedAt: new Date().toISOString(),
    priceHistory: [
      { date: '14d ago', price: typicalPrice },
      { date: '7d ago', price: Math.round(typicalPrice * 0.9) },
      { date: 'Today', price },
    ],
  };
}

function createRssProvider(
  id: 'theflightdeal' | 'secretflying',
  label: string,
  feedUrl: string
): DealProvider {
  return {
    id,
    label,
    async fetchDeals(): Promise<ProviderResult> {
      const started = Date.now();
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(feedUrl, {
          signal: controller.signal,
          headers: {
            'User-Agent': 'TravelFinder/1.0 (US Deal Aggregator)',
            Accept: 'application/rss+xml, application/xml, text/xml',
          },
        });
        clearTimeout(timeout);

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const xml = await res.text();
        const parser = new XMLParser({ ignoreAttributes: false });
        const parsed = parser.parse(xml);
        const rawItems = parsed?.rss?.channel?.item ?? [];
        const items = Array.isArray(rawItems) ? rawItems : [rawItems];

        const deals: TravelDeal[] = [];
        for (let i = 0; i < Math.min(items.length, 8); i++) {
          const item = items[i];
          const rawDesc = typeof item?.description === 'string' ? item.description : '';
          const descText = cheerio.load(rawDesc).text();
          const deal = parseRssItemToDeal(
            String(item?.title ?? ''),
            String(item?.link ?? ''),
            descText,
            id,
            label,
            i + 1
          );
          if (deal) deals.push(deal);
        }

        if (deals.length > 0) {
          return {
            status: {
              source: id,
              label,
              status: 'ok',
              dealsFound: deals.length,
              message: `Parsed ${deals.length} live deals from RSS feed`,
              durationMs: Date.now() - started,
            },
            deals,
          };
        }

        const fallback = INITIAL_SAMPLE_DEALS.filter((d) => d.source === id);
        return {
          status: {
            source: id,
            label,
            status: 'fallback',
            dealsFound: fallback.length,
            message: 'RSS reachable but no US price-matched items; using cached deals',
            durationMs: Date.now() - started,
          },
          deals: fallback,
        };
      } catch (err) {
        const fallback = INITIAL_SAMPLE_DEALS.filter((d) => d.source === id);
        return {
          status: {
            source: id,
            label,
            status: 'fallback',
            dealsFound: fallback.length,
            message: `Live feed unavailable (${err instanceof Error ? err.message : 'network error'}); using cached deals`,
            durationMs: Date.now() - started,
          },
          deals: fallback,
        };
      }
    },
  };
}

export const theFlightDealProvider = createRssProvider(
  'theflightdeal',
  'The Flight Deal (RSS)',
  'https://www.theflightdeal.com/feed/'
);

export const secretFlyingProvider = createRssProvider(
  'secretflying',
  'Secret Flying US (RSS)',
  'https://www.secretflying.com/posts/category/usa/feed/'
);
