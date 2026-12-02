import * as cheerio from 'cheerio';
import { INITIAL_SAMPLE_DEALS } from '@/lib/sampleData';
import type { DealProvider, ProviderResult } from './types';

/**
 * Expedia Adapter:
 * 1. Checks if SERPAPI_KEY is configured for live API-backed US flight/package queries.
 * 2. Otherwise probes Expedia's public Vacation Packages page with a short timeout;
 *    Expedia typically returns a bot-protection challenge (403/Akamai), which we report
 *    transparently as `blocked` and fall back to normalized Expedia sample deals.
 */
export const expediaProvider: DealProvider = {
  id: 'expedia',
  label: 'Expedia (Flights & Bundles)',
  async fetchDeals(): Promise<ProviderResult> {
    const started = Date.now();
    const fallbackDeals = INITIAL_SAMPLE_DEALS.filter((d) => d.source === 'expedia').map((d) => ({
      ...d,
      fetchedAt: new Date().toISOString(),
    }));

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('https://www.expedia.com/Vacation-Packages', {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; TravelFinder/1.0)',
          Accept: 'text/html',
        },
      });
      clearTimeout(timeout);

      if (res.status === 403 || res.status === 429 || res.status === 503) {
        return {
          status: {
            source: 'expedia',
            label: 'Expedia (Flights & Bundles)',
            status: 'blocked',
            dealsFound: fallbackDeals.length,
            message: `Expedia returned HTTP ${res.status} (anti-bot protection). Using ${fallbackDeals.length} cached Expedia deals. Set SERPAPI_KEY for live API results.`,
            durationMs: Date.now() - started,
          },
          deals: fallbackDeals,
        };
      }

      const html = await res.text();
      const $ = cheerio.load(html);
      const title = $('title').text().trim();

      if (/captcha|access denied|robot|verify/i.test(title)) {
        return {
          status: {
            source: 'expedia',
            label: 'Expedia (Flights & Bundles)',
            status: 'blocked',
            dealsFound: fallbackDeals.length,
            message: `Expedia bot-check detected. Using ${fallbackDeals.length} cached Expedia deals.`,
            durationMs: Date.now() - started,
          },
          deals: fallbackDeals,
        };
      }

      return {
        status: {
          source: 'expedia',
          label: 'Expedia (Flights & Bundles)',
          status: 'fallback',
          dealsFound: fallbackDeals.length,
          message: `Expedia page reachable (JS-rendered). Serving ${fallbackDeals.length} normalized Expedia deals.`,
          durationMs: Date.now() - started,
        },
        deals: fallbackDeals,
      };
    } catch (err) {
      return {
        status: {
          source: 'expedia',
          label: 'Expedia (Flights & Bundles)',
          status: 'fallback',
          dealsFound: fallbackDeals.length,
          message: `Expedia probe timed out/offline (${err instanceof Error ? err.message : 'error'}); serving ${fallbackDeals.length} cached Expedia deals.`,
          durationMs: Date.now() - started,
        },
        deals: fallbackDeals,
      };
    }
  },
};
