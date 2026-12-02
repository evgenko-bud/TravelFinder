export type DealType = 'flight' | 'bundle';

export type SourceId =
  | 'expedia'
  | 'booking'
  | 'theflightdeal'
  | 'secretflying'
  | 'amadeus'
  | 'serpapi'
  | 'sample';

export interface PricePoint {
  date: string;
  price: number;
}

export interface TravelDeal {
  id: string;
  title: string;
  originCode: string;
  originCity: string;
  destinationCode: string;
  destinationCity: string;
  region: 'US Domestic' | 'Hawaii & Islands' | 'US Outbound';
  dealType: DealType;
  price: number;
  typicalPrice: number;
  discountPercent: number;
  dealScore: number;
  currency: 'USD';
  departDate: string;
  returnDate: string;
  nights?: number;
  airline: string;
  stops: number;
  hotelName?: string;
  hotelStars?: number;
  source: SourceId;
  sourceLabel: string;
  sourceUrl: string;
  tags: string[];
  fetchedAt: string;
  priceHistory: PricePoint[];
}

export interface WatchlistRule {
  id: string;
  name: string;
  originCode: string; // e.g. 'ORD', 'JFK', or 'ANY'
  destinationCode: string; // e.g. 'MIA', 'HNL', or 'ANY'
  dealType: 'all' | DealType;
  maxPrice: number;
  minDiscountPercent: number;
  enabled: boolean;
  createdAt: string;
  lastTriggeredAt?: string;
}

export interface DealAlert {
  id: string;
  ruleId: string;
  ruleName: string;
  dealId: string;
  dealTitle: string;
  originCode: string;
  destinationCode: string;
  dealType: DealType;
  price: number;
  discountPercent: number;
  sourceLabel: string;
  createdAt: string;
  read: boolean;
}

export interface ProviderStatus {
  source: SourceId;
  label: string;
  status: 'ok' | 'blocked' | 'fallback' | 'error';
  dealsFound: number;
  message: string;
  durationMs: number;
}

export interface ScrapeRunLog {
  id: string;
  startedAt: string;
  finishedAt: string;
  dealsFound: number;
  newDeals: number;
  alertsTriggered: number;
  status: 'success' | 'partial' | 'error';
  providers: ProviderStatus[];
}

export interface SchedulerConfig {
  enabled: boolean;
  intervalMinutes: number; // Free / No-API polling interval
  apiIntervalHours: number; // 0 = manual only, 1, 3, 6, 24
  lastRunAt?: string;
  lastApiRunAt?: string;
  nextRunAt?: string;
}

export interface UserPreferences {
  homeAirportCode: string; // e.g. 'ORD', 'JFK', or 'ALL'
  onlyLocalDeals: boolean;
}

export interface TrackedTrip {
  id: string;
  name: string;
  originCode: string;
  destinationCode: string;
  departDate: string;
  returnDate: string;
  dealType: DealType;
  targetPrice?: number;
  lastPrice?: number;
  lowestPrice?: number;
  priceHistory: PricePoint[];
  createdAt: string;
  lastCheckedAt?: string;
}

export interface StoreData {
  deals: TravelDeal[];
  watchlist: WatchlistRule[];
  alerts: DealAlert[];
  trackedTrips: TrackedTrip[];
  scrapeLogs: ScrapeRunLog[];
  scheduler: SchedulerConfig;
  preferences: UserPreferences;
}
