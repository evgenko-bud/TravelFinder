import { NextResponse } from 'next/server';
import { runDealScan } from '@/lib/parsers/orchestrator';

export async function GET() {
  try {
    const result = await runDealScan();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Cron refresh failed' },
      { status: 500 }
    );
  }
}
