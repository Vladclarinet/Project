import { NextResponse } from 'next/server';
import { exportBackup, importBackup } from '@/lib/db';
import type { FamilyData } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const json = exportBackup();
  const download = new URL(request.url).searchParams.get('download') === '1';
  return new NextResponse(json, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...(download ? { 'Content-Disposition': 'attachment; filename="family-backup.json"' } : {}),
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data: FamilyData = body.data || body;
    const result = importBackup(data);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 400 });
  }
}
