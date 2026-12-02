import type { ProviderStatus, SourceId, TravelDeal } from '@/types/travel';

export interface ProviderResult {
  status: ProviderStatus;
  deals: TravelDeal[];
}

export interface DealProvider {
  id: SourceId;
  label: string;
  fetchDeals(): Promise<ProviderResult>;
}
