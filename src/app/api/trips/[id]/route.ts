import { NextRequest, NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const store = await readStore();
  store.trackedTrips = store.trackedTrips.filter((t) => t.id !== id);
  await writeStore(store);
  return NextResponse.json({ ok: true });
}
