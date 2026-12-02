import { NextRequest, NextResponse } from 'next/server';
import { readStore, writeStore } from '@/lib/storage';

export async function GET() {
  const store = await readStore();
  return NextResponse.json({ alerts: store.alerts });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as { id?: string; markAllRead?: boolean };
  const store = await readStore();

  if (body.markAllRead) {
    store.alerts = store.alerts.map((a) => ({ ...a, read: true }));
  } else if (body.id) {
    store.alerts = store.alerts.map((a) =>
      a.id === body.id ? { ...a, read: true } : a
    );
  }

  await writeStore(store);
  return NextResponse.json({ alerts: store.alerts });
}
