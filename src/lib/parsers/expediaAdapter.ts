import { INITIAL_SAMPLE_DEALS } from '@/lib/sampleData';
import { fetchSerpApiFlights } from './serpapiProvider';
import type { DealProvider, ProviderResult } from './types';

/**
 * Expedia Adapter:
 * - When SERPAPI_KEY is set, fetches live US fares via SerpAPI.
 * - Otherwise serves cached Expedia-format flight & Flight+Hotel bundle deals
 *   without triggering WAF/bot-protection blocks.
 */
export const expediaProvider: DealProvider = {
  id: 'expedia',
  label: 'Expedia (Flights & Bundles)',
  requiresApi: true,
  async fetchDeals(options): Promise<ProviderResult> {
    const started = Date.now();
    const cachedDeals = INITIAL_SAMPLE_DEALS.filter((d) => d.source === 'expedia').map((d) => ({
      ...d,
      fetchedAt: new Date().toISOString(),
    }));

    if (process.env.SERPAPI_KEY && options?.allowApi !== false) {
      const live = await fetchSerpApiFlights('ORD', 'MIA', 'expedia', 'Expedia');
      if (live.deals.length > 0) {
        return {
          status: {
            ...live.status,
            label: 'Expedia (Flights & Bundles)',
            dealsFound: live.deals.length + cachedDeals.length,
          },
          deals: [...live.deals, ...cachedDeals],
        };
      }
    }

    const reason =
      process.env.SERPAPI_KEY && options?.allowApi === false
        ? 'API cooldown active (saving SerpAPI quota); serving cached Expedia deals.'
        : `Direct scraping skipped (Expedia WAF). Serving ${cachedDeals.length} cached deals. Add SERPAPI_KEY or AMADEUS_CLIENT_ID in .env.local for live fares.`;

    return {
      status: {
        source: 'expedia',
        label: 'Expedia (Flights & Bundles)',
        status: 'fallback',
        dealsFound: cachedDeals.length,
        message: reason,
        durationMs: Date.now() - started,
      },
      deals: cachedDeals,
    };
  },
};
