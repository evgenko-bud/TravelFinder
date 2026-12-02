import { NextRequest, NextResponse } from 'next/server';
import { runDealScan, type ScanMode } from '@/lib/parsers/orchestrator';

export async function POST(req: NextRequest) {
  try {
    let mode: ScanMode = 'auto';
    try {
      const body = (await req.json()) as { mode?: ScanMode };
      if (body.mode === 'force' || body.mode === 'skip' || body.mode === 'auto') {
        mode = body.mode;
      }
    } catch {
      // Empty body defaults to 'auto'
    }

    const result = await runDealScan({ mode });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Scan failed' },
      { status: 500 }
    );
  }
}
