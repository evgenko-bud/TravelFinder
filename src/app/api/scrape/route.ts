import { NextResponse } from 'next/server';
import { runDealScan } from '@/lib/parsers/orchestrator';

export async function POST() {
  try {
    const result = await runDealScan();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Scan failed' },
      { status: 500 }
    );
  }
}
