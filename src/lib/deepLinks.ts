import type { DealType } from '@/types/travel';

export interface DeepLinks {
  googleFlightsUrl: string;
  expediaUrl: string;
  bookingUrl: string;
  primaryUrl: string;
}

export function buildBookingLinks(input: {
  originCode: string;
  destinationCode: string;
  departDate: string;
  returnDate: string;
  dealType: DealType;
  source?: string;
  fallbackUrl?: string;
}): DeepLinks {
  const o = encodeURIComponent(input.originCode);
  const d = encodeURIComponent(input.destinationCode);
  const dep = encodeURIComponent(input.departDate);
  const ret = encodeURIComponent(input.returnDate);

  const googleFlightsUrl = `https://www.google.com/travel/flights?q=Flights%20to%20${d}%20from%20${o}%20on%20${dep}%20through%20${ret}`;

  const expediaUrl =
    input.dealType === 'bundle'
      ? `https://www.expedia.com/Hotel-Search?destination=${d}&startDate=${dep}&endDate=${ret}&origin=${o}&packageType=fh`
      : `https://www.expedia.com/Flights-Search?flight-type=on&mode=search&trip=roundtrip&leg1=from:${o},to:${d},departure:${dep}TANYT&leg2=from:${d},to:${o},departure:${ret}TANYT&passengers=adults:1`;

  const bookingUrl =
    input.dealType === 'bundle'
      ? `https://www.booking.com/searchresults.html?ss=${d}&checkin=${dep}&checkout=${ret}`
      : `https://www.booking.com/flights/${o}-${d}/?type=ROUNDTRIP&depart=${dep}&return=${ret}`;

  const primaryUrl =
    input.source === 'expedia'
      ? expediaUrl
      : input.source === 'booking'
        ? bookingUrl
        : input.fallbackUrl || googleFlightsUrl;

  return {
    googleFlightsUrl,
    expediaUrl,
    bookingUrl,
    primaryUrl,
  };
}
