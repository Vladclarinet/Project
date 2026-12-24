import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import { uploadsDir } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

export async function GET(_request: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  if (!/^[\w.-]+$/.test(name)) return NextResponse.json({ error: 'Некорректное имя файла' }, { status: 400 });
  const filePath = path.join(uploadsDir, name);
  if (!fs.existsSync(filePath)) return NextResponse.json({ error: 'Файл не найден' }, { status: 404 });
  const ext = name.split('.').pop() || '';
  const data = fs.readFileSync(filePath);
  return new NextResponse(new Uint8Array(data), {
    headers: { 'Content-Type': TYPES[ext] || 'application/octet-stream' },
  });
}
