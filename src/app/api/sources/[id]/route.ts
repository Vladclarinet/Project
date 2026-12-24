import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

const sourceFields = ['person_id', 'title', 'archive', 'document_number', 'document_date', 'url', 'event_place', 'credibility', 'comment'] as const;

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    const body = await request.json();
    const fields = sourceFields.filter((f) => body[f] !== undefined);
    if (fields.length === 0) return NextResponse.json({ error: 'Нет полей для обновления' }, { status: 400 });
    const db = getDb();
    const result = db.prepare(`UPDATE sources SET ${fields.map((f) => `${f} = ?`).join(', ')} WHERE id = ?`)
      .run(...fields.map((f) => (f === 'person_id' ? Number(body[f]) : body[f])), Number(id));
    if (result.changes === 0) return NextResponse.json({ error: 'Не найден' }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const db = getDb();
  const result = db.prepare('DELETE FROM sources WHERE id = ?').run(Number(id));
  if (result.changes === 0) return NextResponse.json({ error: 'Не найден' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
