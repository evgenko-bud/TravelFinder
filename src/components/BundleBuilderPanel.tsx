'use client';

import { useState } from 'react';
import { Building2, ExternalLink, Layers, Plane, Sparkles } from 'lucide-react';
import { ORIGIN_OPTIONS } from '@/lib/airports';

interface BuiltBundle {
  id: string;
  originCode: string;
  destinationCode: string;
  departDate: string;
  returnDate: string;
  nights: number;
  airline: string;
  flightPrice: number;
  hotelName: string;
  hotelStars: number;
  hotelNightlyRate: number;
  hotelSeparate: number;
  separateTotal: number;
  bundlePrice: number;
  savings: number;
  savingsPercent: number;
  dataSource: string;
  links: {
    googleFlightsUrl: string;
    expediaUrl: string;
    bookingUrl: string;
  };
}

interface BundleBuilderPanelProps {
  defaultOriginCode?: string;
}

const DESTINATIONS = [
  { code: 'MIA_M', label: '📍 South Florida (MIA, FLL, PBI)' },
  { code: 'NYC', label: '📍 New York Metro (JFK, LGA, EWR)' },
  { code: 'LAX_M', label: '📍 Los Angeles Metro (LAX, BUR, SNA)' },
  { code: 'SFO_M', label: '📍 SF Bay Area (SFO, OAK, SJC)' },
  { code: 'ORL_M', label: '📍 Orlando Metro (MCO, SFB)' },
  { code: 'TPA_M', label: '📍 Tampa Bay (TPA, PIE, SRQ)' },
  { code: 'WAS', label: '📍 Washington DC Metro (IAD, DCA, BWI)' },
  { code: 'CHI', label: '📍 Chicago Metro (ORD, MDW)' },
  { code: 'BOS_M', label: '📍 Boston / New England (BOS, PVD)' },
  { code: 'MIA', label: 'Miami (MIA)' },
  { code: 'FLL', label: 'Fort Lauderdale (FLL)' },
  { code: 'HNL', label: 'Honolulu (HNL)' },
  { code: 'OGG', label: 'Maui (OGG)' },
  { code: 'KOA', label: 'Kona, Big Island (KOA)' },
  { code: 'LIH', label: 'Kauai (LIH)' },
  { code: 'LAS', label: 'Las Vegas (LAS)' },
  { code: 'MCO', label: 'Orlando (MCO)' },
  { code: 'TPA', label: 'Tampa (TPA)' },
  { code: 'JFK', label: 'New York (JFK)' },
  { code: 'LAX', label: 'Los Angeles (LAX)' },
  { code: 'SAN', label: 'San Diego (SAN)' },
  { code: 'SFO', label: 'San Francisco (SFO)' },
  { code: 'SEA', label: 'Seattle (SEA)' },
  { code: 'DEN', label: 'Denver (DEN)' },
  { code: 'AUS', label: 'Austin (AUS)' },
  { code: 'BNA', label: 'Nashville (BNA)' },
  { code: 'MSY', label: 'New Orleans (MSY)' },
  { code: 'PHX', label: 'Phoenix (PHX)' },
  { code: 'BOS', label: 'Boston (BOS)' },
  { code: 'SJU', label: 'San Juan, Puerto Rico (SJU)' },
  { code: 'STT', label: 'St. Thomas, USVI (STT)' },
  { code: 'CUN', label: 'Cancun (CUN)' },
  { code: 'PUJ', label: 'Punta Cana (PUJ)' },
  { code: 'SJD', label: 'Los Cabos (SJD)' },
];

export function BundleBuilderPanel({ defaultOriginCode }: BundleBuilderPanelProps) {
  const [originCode, setOriginCode] = useState(
    defaultOriginCode && defaultOriginCode !== 'ALL' ? defaultOriginCode : 'ORD'
  );
  const [destinationCode, setDestinationCode] = useState('MIA');
  const [departDate, setDepartDate] = useState('2027-01-16');
  const [returnDate, setReturnDate] = useState('2027-01-20');
  const [hotelStars, setHotelStars] = useState('4');
  const [bundles, setBundles] = useState<BuiltBundle[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleBuild(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/bundles/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originCode,
          destinationCode,
          departDate,
          returnDate,
          hotelStars: Number(hotelStars),
        }),
      });
      const data = await res.json();
      setBundles(data.bundles ?? []);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleBuild}
        className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Flight + Hotel Bundle Builder
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare booking flight + hotel separately vs. bundled package pricing with pre-filled Expedia & Booking.com links.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Origin / Metro
            </label>
            <select
              value={originCode}
              onChange={(e) => setOriginCode(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
            >
              {ORIGIN_OPTIONS.filter((o) => o.code !== 'ALL').map((o) => (
                <option key={o.code} value={o.code}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Destination
            </label>
            <select
              value={destinationCode}
              onChange={(e) => setDestinationCode(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
            >
              {DESTINATIONS.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Depart Date
            </label>
            <input
              type="date"
              value={departDate}
              onChange={(e) => setDepartDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Return Date
            </label>
            <input
              type="date"
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Min Hotel Stars
            </label>
            <select
              value={hotelStars}
              onChange={(e) => setHotelStars(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="3">3★ &amp; Up</option>
              <option value="4">4★ &amp; Up</option>
              <option value="5">5★ Luxury</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-50 transition"
        >
          <Sparkles className="h-4 w-4" />
          {loading ? 'Building Bundles...' : 'Build & Compare Bundles'}
        </button>
      </form>

      {bundles.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {bundles.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-bold text-purple-800">
                    {b.hotelStars}★ Hotel + Flight
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    Save ${b.savings} ({b.savingsPercent}%)
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">{b.hotelName}</h3>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                  <Plane className="h-3.5 w-3.5 text-indigo-600" />
                  {b.originCode} → {b.destinationCode} ({b.airline}) • {b.nights} nights
                </p>

                <div className="mt-3 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs space-y-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Flight roundtrip:</span>
                    <span className="font-semibold">${b.flightPrice}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>
                      Hotel ({b.nights} × ${b.hotelNightlyRate}/nt):
                    </span>
                    <span className="font-semibold">${b.hotelSeparate}</span>
                  </div>
                  <div className="flex justify-between text-slate-400 border-t border-slate-200 pt-1">
                    <span>Booked separately:</span>
                    <span className="line-through">${b.separateTotal}</span>
                  </div>
                  <div className="flex justify-between text-slate-900 font-extrabold text-sm pt-0.5">
                    <span>Estimated Bundle:</span>
                    <span className="text-purple-700">${b.bundlePrice}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <a
                  href={b.links.expediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  Expedia
                  <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href={b.links.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Booking.com
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
