import { NextRequest, NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json()) as { enabled?: boolean };
  const store = await readStore();
  const idx = store.watchlist.findIndex((r) => r.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Rule not found' }, { status: 404 });
  }
  if (typeof body.enabled === 'boolean') {
    store.watchlist[idx] = { ...store.watchlist[idx], enabled: body.enabled };
  }
  await writeStore(store);
  return NextResponse.json({ rule: store.watchlist[idx] });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const store = await readStore();
  store.watchlist = store.watchlist.filter((r) => r.id !== id);
  await writeStore(store);
  return NextResponse.json({ ok: true });
}
