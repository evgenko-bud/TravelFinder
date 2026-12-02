# TravelFinder US

A Next.js (TypeScript + Tailwind CSS) web application to catch discounted **US flights** and **Flight + Hotel bundles** across Expedia, Booking.com, and public US travel deal RSS feeds.

## Features
- **Flight-Only & Flight + Hotel Bundle Filters**: Toggle between all deals, flights only, or Flight+Hotel packages, filter by US origin hub (`JFK`, `LAX`, `ORD`, `SFO`, `MIA`, `DFW`, `ATL`, `BOS`, `SEA`), max price, source, and keyword search.
- **Deal Score & Price History**: Each deal is scored `0–100` based on savings vs. typical 30-day fare, nonstop routing, and bundle star rating, with an interactive historical price trend chart.
- **Hybrid Deal Parsers**:
  - Live RSS/HTML parsers for **The Flight Deal** and **Secret Flying (USA)** (`src/lib/parsers/rssDeals.ts`).
  - Pluggable **Expedia** (`src/lib/parsers/expediaAdapter.ts`) and **Booking.com** (`src/lib/parsers/bookingAdapter.ts`) adapters that probe cleanly, report anti-bot/WAF status transparently, and fall back to normalized US sample deals.
- **Watchlist & Price-Drop Alerts**: Create target rules (origin, destination, flight/bundle, max price, min % off) and receive alerts when matching deals are scanned.
- **Background Scheduler & Cron Endpoint**: Configurable in-process auto-polling (`5m`–`60m`) plus `GET /api/cron/refresh` for external cron triggers.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
