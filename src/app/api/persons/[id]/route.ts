import { NextResponse } from 'next/server';
import { getDb, getPerson, updatePerson, deletePerson } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const person = getPerson(Number(id));
  if (!person) return NextResponse.json({ error: 'Не найден' }, { status: 404 });
  const db = getDb();
  const parents = db.prepare('SELECT parent_id FROM parent_child WHERE child_id = ?').all(person.id);
  const children = db.prepare('SELECT child_id FROM parent_child WHERE parent_id = ?').all(person.id);
  const spouses = db.prepare('SELECT * FROM spouses WHERE person_a = ? OR person_b = ?').all(person.id, person.id);
  const sources = db.prepare('SELECT * FROM sources WHERE person_id = ? ORDER BY id DESC').all(person.id);
  const places = db.prepare('SELECT * FROM places WHERE person_id = ?').all(person.id);
  return NextResponse.json({ person, parents, children, spouses, sources, places });
}

export async function PATCH(request: Request, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    const body = await request.json();
    const ok = updatePerson(Number(id), body);
    if (!ok) return NextResponse.json({ error: 'Не найдено полей для обновления' }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const ok = deletePerson(Number(id));
  if (!ok) return NextResponse.json({ error: 'Не найден' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
