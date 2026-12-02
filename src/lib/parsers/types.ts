import type { ProviderStatus, SourceId, TravelDeal } from '@/types/travel';

export interface ProviderResult {
  status: ProviderStatus;
  deals: TravelDeal[];
}

export interface FetchDealsOptions {
  allowApi?: boolean;
}

export interface DealProvider {
  id: SourceId;
  label: string;
  requiresApi?: boolean;
  fetchDeals(options?: FetchDealsOptions): Promise<ProviderResult>;
}
