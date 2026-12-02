import { expandOriginCodes } from './airports';
import type { DealAlert, TravelDeal, WatchlistRule } from '@/types/travel';

export function computeDiscountPercent(price: number, typicalPrice: number): number {
  if (!typicalPrice || typicalPrice <= price) return 0;
  return Math.round(((typicalPrice - price) / typicalPrice) * 100);
}

export function computeDealScore(input: {
  price: number;
  typicalPrice: number;
  stops: number;
  dealType: 'flight' | 'bundle';
  hotelStars?: number;
}): number {
  const discount = computeDiscountPercent(input.price, input.typicalPrice);
  // Base score from discount percentage (up to 75 pts)
  let score = Math.min(75, Math.round(discount * 1.45));

  // Nonstop bonus
  if (input.stops === 0) score += 12;
  else if (input.stops === 1) score += 5;

  // Bundle value bonus
  if (input.dealType === 'bundle') {
    score += 8;
    if ((input.hotelStars ?? 0) >= 4) score += 5;
  } else {
    // Low absolute fare bonus for US flights
    if (input.price < 150) score += 8;
    else if (input.price < 250) score += 4;
  }

  return Math.max(25, Math.min(99, score));
}

export function doesDealMatchRule(deal: TravelDeal, rule: WatchlistRule): boolean {
  if (!rule.enabled) return false;

  if (rule.dealType !== 'all' && deal.dealType !== rule.dealType) {
    return false;
  }

  if (rule.originCode !== 'ANY') {
    const allowed = expandOriginCodes(rule.originCode);
    if (!allowed.includes(deal.originCode.toUpperCase())) {
      return false;
    }
  }

  if (
    rule.destinationCode !== 'ANY' &&
    deal.destinationCode.toUpperCase() !== rule.destinationCode.toUpperCase()
  ) {
    return false;
  }

  if (deal.price > rule.maxPrice) {
    return false;
  }

  if (deal.discountPercent < rule.minDiscountPercent) {
    return false;
  }

  return true;
}

export function evaluateWatchlistAlerts(
  deals: TravelDeal[],
  rules: WatchlistRule[],
  existingAlerts: DealAlert[]
): { newAlerts: DealAlert[]; updatedRules: WatchlistRule[] } {
  const existingKeys = new Set(existingAlerts.map((a) => `${a.ruleId}::${a.dealId}`));
  const newAlerts: DealAlert[] = [];
  const now = new Date().toISOString();
  const triggeredRuleIds = new Set<string>();

  for (const rule of rules) {
    for (const deal of deals) {
      if (!doesDealMatchRule(deal, rule)) continue;
      const key = `${rule.id}::${deal.id}`;
      if (existingKeys.has(key)) continue;

      existingKeys.add(key);
      triggeredRuleIds.add(rule.id);
      newAlerts.push({
        id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ruleId: rule.id,
        ruleName: rule.name,
        dealId: deal.id,
        dealTitle: deal.title,
        originCode: deal.originCode,
        destinationCode: deal.destinationCode,
        dealType: deal.dealType,
        price: deal.price,
        discountPercent: deal.discountPercent,
        sourceLabel: deal.sourceLabel,
        createdAt: now,
        read: false,
      });
    }
  }

  const updatedRules = rules.map((r) =>
    triggeredRuleIds.has(r.id) ? { ...r, lastTriggeredAt: now } : r
  );

  return { newAlerts, updatedRules };
}
