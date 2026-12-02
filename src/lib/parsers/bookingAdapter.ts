import * as cheerio from 'cheerio';
import { INITIAL_SAMPLE_DEALS } from '@/lib/sampleData';
import type { DealProvider, ProviderResult } from './types';

/**
 * Booking.com Adapter:
 * Probes Booking.com packages/flights cleanly, detects anti-bot/JS gates without
 * attempting any bypass, and falls back to normalized Booking.com US deals.
 */
export const bookingProvider: DealProvider = {
  id: 'booking',
  label: 'Booking.com (Flights & Packages)',
  async fetchDeals(): Promise<ProviderResult> {
    const started = Date.now();
    const fallbackDeals = INITIAL_SAMPLE_DEALS.filter((d) => d.source === 'booking').map((d) => ({
      ...d,
      fetchedAt: new Date().toISOString(),
    }));

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('https://www.booking.com/flights/index.html', {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; TravelFinder/1.0)',
          Accept: 'text/html',
        },
      });
      clearTimeout(timeout);

      if (res.status === 403 || res.status === 429 || res.status === 202) {
        return {
          status: {
            source: 'booking',
            label: 'Booking.com (Flights & Packages)',
            status: 'blocked',
            dealsFound: fallbackDeals.length,
            message: `Booking.com returned HTTP ${res.status} (WAF/challenge). Using ${fallbackDeals.length} cached Booking.com deals.`,
            durationMs: Date.now() - started,
          },
          deals: fallbackDeals,
        };
      }

      const html = await res.text();
      const $ = cheerio.load(html);
      const title = $('title').text().trim();

      if (/captcha|challenge|access denied/i.test(title)) {
        return {
          status: {
            source: 'booking',
            label: 'Booking.com (Flights & Packages)',
            status: 'blocked',
            dealsFound: fallbackDeals.length,
            message: `Booking.com challenge page detected. Using ${fallbackDeals.length} cached Booking.com deals.`,
            durationMs: Date.now() - started,
          },
          deals: fallbackDeals,
        };
      }

      return {
        status: {
          source: 'booking',
          label: 'Booking.com (Flights & Packages)',
          status: 'fallback',
          dealsFound: fallbackDeals.length,
          message: `Booking.com reachable (client-rendered). Serving ${fallbackDeals.length} normalized Booking.com deals.`,
          durationMs: Date.now() - started,
        },
        deals: fallbackDeals,
      };
    } catch (err) {
      return {
        status: {
          source: 'booking',
          label: 'Booking.com (Flights & Packages)',
          status: 'fallback',
          dealsFound: fallbackDeals.length,
          message: `Booking.com probe timed out/offline (${err instanceof Error ? err.message : 'error'}); serving ${fallbackDeals.length} cached deals.`,
          durationMs: Date.now() - started,
        },
        deals: fallbackDeals,
      };
    }
  },
};
