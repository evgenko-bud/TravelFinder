export interface MetroGroup {
  code: string;
  label: string;
  airports: string[];
}

export const METRO_GROUPS: MetroGroup[] = [
  { code: 'NYC', label: 'New York Metro (JFK, LGA, EWR)', airports: ['JFK', 'LGA', 'EWR'] },
  { code: 'CHI', label: 'Chicago Metro (ORD, MDW)', airports: ['ORD', 'MDW'] },
  { code: 'WAS', label: 'Washington DC Metro (IAD, DCA, BWI)', airports: ['IAD', 'DCA', 'BWI'] },
  { code: 'LAX_M', label: 'Los Angeles Metro (LAX, BUR, SNA, ONT)', airports: ['LAX', 'BUR', 'SNA', 'ONT'] },
  { code: 'SFO_M', label: 'SF Bay Area (SFO, OAK, SJC)', airports: ['SFO', 'OAK', 'SJC'] },
  { code: 'MIA_M', label: 'South Florida (MIA, FLL, PBI)', airports: ['MIA', 'FLL', 'PBI'] },
  { code: 'DFW_M', label: 'Dallas Metro (DFW, DAL)', airports: ['DFW', 'DAL'] },
  { code: 'HOU_M', label: 'Houston Metro (IAH, HOU)', airports: ['IAH', 'HOU'] },
  { code: 'BOS_M', label: 'Boston / New England (BOS, PVD, MHT)', airports: ['BOS', 'PVD', 'MHT'] },
  { code: 'PHL_M', label: 'Philadelphia Metro (PHL, ACY, TTN)', airports: ['PHL', 'ACY', 'TTN'] },
  { code: 'TPA_M', label: 'Tampa Bay (TPA, PIE, SRQ)', airports: ['TPA', 'PIE', 'SRQ'] },
  { code: 'ORL_M', label: 'Orlando Metro (MCO, SFB)', airports: ['MCO', 'SFB'] },
  { code: 'DEN_M', label: 'Colorado Front Range (DEN, COS)', airports: ['DEN', 'COS'] },
];

export const ORIGIN_OPTIONS = [
  { code: 'ALL', label: 'All US Origins' },
  ...METRO_GROUPS.map((m) => ({ code: m.code, label: `📍 ${m.label}` })),
  { code: 'ATL', label: 'Atlanta (ATL)' },
  { code: 'AUS', label: 'Austin (AUS)' },
  { code: 'BWI', label: 'Baltimore (BWI)' },
  { code: 'BOS', label: 'Boston (BOS)' },
  { code: 'CLT', label: 'Charlotte (CLT)' },
  { code: 'ORD', label: 'Chicago O’Hare (ORD)' },
  { code: 'MDW', label: 'Chicago Midway (MDW)' },
  { code: 'DFW', label: 'Dallas/Fort Worth (DFW)' },
  { code: 'DAL', label: 'Dallas Love Field (DAL)' },
  { code: 'DEN', label: 'Denver (DEN)' },
  { code: 'DTW', label: 'Detroit (DTW)' },
  { code: 'FLL', label: 'Fort Lauderdale (FLL)' },
  { code: 'HNL', label: 'Honolulu (HNL)' },
  { code: 'IAH', label: 'Houston Bush (IAH)' },
  { code: 'HOU', label: 'Houston Hobby (HOU)' },
  { code: 'LAS', label: 'Las Vegas (LAS)' },
  { code: 'LAX', label: 'Los Angeles (LAX)' },
  { code: 'MIA', label: 'Miami (MIA)' },
  { code: 'MSP', label: 'Minneapolis (MSP)' },
  { code: 'BNA', label: 'Nashville (BNA)' },
  { code: 'MSY', label: 'New Orleans (MSY)' },
  { code: 'JFK', label: 'New York (JFK)' },
  { code: 'LGA', label: 'New York (LGA)' },
  { code: 'EWR', label: 'Newark (EWR)' },
  { code: 'OAK', label: 'Oakland (OAK)' },
  { code: 'MCO', label: 'Orlando (MCO)' },
  { code: 'PHL', label: 'Philadelphia (PHL)' },
  { code: 'PHX', label: 'Phoenix (PHX)' },
  { code: 'PDX', label: 'Portland (PDX)' },
  { code: 'RDU', label: 'Raleigh-Durham (RDU)' },
  { code: 'SLC', label: 'Salt Lake City (SLC)' },
  { code: 'SAN', label: 'San Diego (SAN)' },
  { code: 'SFO', label: 'San Francisco (SFO)' },
  { code: 'SJC', label: 'San Jose (SJC)' },
  { code: 'SJU', label: 'San Juan (SJU)' },
  { code: 'SEA', label: 'Seattle (SEA)' },
  { code: 'TPA', label: 'Tampa (TPA)' },
  { code: 'DCA', label: 'Washington Reagan (DCA)' },
  { code: 'IAD', label: 'Washington Dulles (IAD)' },
];

export function expandOriginCodes(code: string): string[] {
  const upper = code.trim().toUpperCase();
  const metro = METRO_GROUPS.find((m) => m.code === upper);
  if (metro) return metro.airports;
  return [upper];
}

export function isValidOriginCode(code: string): boolean {
  const upper = code.trim().toUpperCase();
  if (upper === 'ALL') return true;
  if (METRO_GROUPS.some((m) => m.code === upper)) return true;
  return /^[A-Z]{3}$/.test(upper);
}

const BUDGET_CARRIERS = ['spirit', 'frontier', 'allegiant', 'sun country', 'breeze', 'avelo'];

export function isBudgetAirline(airline: string): boolean {
  const lower = airline.toLowerCase();
  return BUDGET_CARRIERS.some((c) => lower.includes(c));
}

export function isWeekendTrip(departDate: string, returnDate: string): boolean {
  const dep = new Date(`${departDate}T12:00:00Z`);
  const ret = new Date(`${returnDate}T12:00:00Z`);
  if (Number.isNaN(dep.getTime()) || Number.isNaN(ret.getTime())) return false;
  const diffDays = (ret.getTime() - dep.getTime()) / 86400_000;
  const depDay = dep.getUTCDay(); // 0=Sun..6=Sat
  const retDay = ret.getUTCDay();
  // Depart Thu(4), Fri(5), or Sat(6) and return Sun(0), Mon(1), or Tue(2) within 2-5 days
  return diffDays >= 2 && diffDays <= 5 && [4, 5, 6].includes(depDay) && [0, 1, 2].includes(retDay);
}
