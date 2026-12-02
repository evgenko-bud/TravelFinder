import { INITIAL_SAMPLE_DEALS } from '@/lib/sampleData';
import { fetchSerpApiFlights } from './serpapiProvider';
import type { DealProvider, ProviderResult } from './types';

/**
 * Booking.com Adapter:
 * - When SERPAPI_KEY is set, fetches live US fares via SerpAPI.
 * - Otherwise serves cached Booking.com-format flight & package deals
 *   without triggering WAF/bot-protection blocks.
 */
export const bookingProvider: DealProvider = {
  id: 'booking',
  label: 'Booking.com (Flights & Packages)',
  requiresApi: true,
  async fetchDeals(options): Promise<ProviderResult> {
    const started = Date.now();
    const cachedDeals = INITIAL_SAMPLE_DEALS.filter((d) => d.source === 'booking').map((d) => ({
      ...d,
      fetchedAt: new Date().toISOString(),
    }));

    if (process.env.SERPAPI_KEY && options?.allowApi !== false) {
      const live = await fetchSerpApiFlights('JFK', 'LAX', 'booking', 'Booking.com');
      if (live.deals.length > 0) {
        return {
          status: {
            ...live.status,
            label: 'Booking.com (Flights & Packages)',
            dealsFound: live.deals.length + cachedDeals.length,
          },
          deals: [...live.deals, ...cachedDeals],
        };
      }
    }

    const reason =
      process.env.SERPAPI_KEY && options?.allowApi === false
        ? 'API cooldown active (saving SerpAPI quota); serving cached Booking.com deals.'
        : `Direct scraping skipped (Booking.com WAF). Serving ${cachedDeals.length} cached deals. Add SERPAPI_KEY or AMADEUS_CLIENT_ID in .env.local for live fares.`;

    return {
      status: {
        source: 'booking',
        label: 'Booking.com (Flights & Packages)',
        status: 'fallback',
        dealsFound: cachedDeals.length,
        message: reason,
        durationMs: Date.now() - started,
      },
      deals: cachedDeals,
    };
  },
};
