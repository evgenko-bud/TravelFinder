'use client';

import { X, ExternalLink, Plane, Building2, Calendar, TrendingDown } from 'lucide-react';
import { PriceHistoryChart } from './PriceHistoryChart';
import { buildBookingLinks } from '@/lib/deepLinks';
import type { TravelDeal } from '@/types/travel';

interface DealModalProps {
  deal: TravelDeal | null;
  onClose: () => void;
}

export function DealModal({ deal, onClose }: DealModalProps) {
  if (!deal) return null;

  const links = buildBookingLinks({
    originCode: deal.originCode,
    destinationCode: deal.destinationCode,
    departDate: deal.departDate,
    returnDate: deal.returnDate,
    dealType: deal.dealType,
    source: deal.source,
    fallbackUrl: deal.sourceUrl,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 bg-slate-50/70">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  deal.dealType === 'bundle'
                    ? 'bg-purple-100 text-purple-800'
                    : 'bg-sky-100 text-sky-800'
                }`}
              >
                {deal.dealType === 'bundle' ? (
                  <>
                    <Building2 className="h-3.5 w-3.5" /> Flight + Hotel Bundle
                  </>
                ) : (
                  <>
                    <Plane className="h-3.5 w-3.5" /> Flight Only
                  </>
                )}
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                Deal Score {deal.dealScore}/100
              </span>
              <span className="text-xs text-slate-500 font-medium">
                via {deal.sourceLabel}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900">{deal.title}</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              {deal.originCity} ({deal.originCode}) → {deal.destinationCity} ({deal.destinationCode})
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Price Summary */}
          <div className="grid grid-cols-3 gap-4 rounded-xl bg-slate-50 p-4 border border-slate-100">
            <div>
              <p className="text-xs font-medium text-slate-500">Current Deal</p>
              <p className="text-2xl font-extrabold text-slate-900">${deal.price}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Typical Fare</p>
              <p className="text-xl font-semibold text-slate-400 line-through">
                ${deal.typicalPrice}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">You Save</p>
              <p className="text-xl font-bold text-emerald-600 flex items-center gap-1">
                <TrendingDown className="h-5 w-5" />
                {deal.discountPercent}% (${deal.typicalPrice - deal.price})
              </p>
            </div>
          </div>

          {/* Trip Details */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" /> Travel Dates
              </p>
              <p className="font-semibold text-slate-800 mt-1">
                {deal.departDate} → {deal.returnDate}
                {deal.nights ? ` (${deal.nights} nights)` : ''}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <Plane className="h-3.5 w-3.5" /> Carrier & Stops
              </p>
              <p className="font-semibold text-slate-800 mt-1">
                {deal.airline} • {deal.stops === 0 ? 'Nonstop' : `${deal.stops} stop`}
              </p>
            </div>
            {deal.hotelName && (
              <div className="col-span-2 rounded-lg border border-purple-200 bg-purple-50/50 p-3">
                <p className="text-xs text-purple-700 font-medium flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5" /> Included Hotel
                </p>
                <p className="font-semibold text-slate-900 mt-0.5">
                  {deal.hotelName} {deal.hotelStars ? `(${'★'.repeat(deal.hotelStars)})` : ''}
                </p>
              </div>
            )}
          </div>

          {/* Price History Chart */}
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-slate-800">
                Historical Price Trend
              </h3>
              <span className="text-xs text-slate-500">USD per traveler</span>
            </div>
            <PriceHistoryChart
              points={deal.priceHistory}
              typicalPrice={deal.typicalPrice}
              currentPrice={deal.price}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap gap-1.5">
              {deal.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
                >
                  {tag}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={links.googleFlightsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Google Flights <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={links.expediaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Expedia <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href={links.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
              >
                Booking.com <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
