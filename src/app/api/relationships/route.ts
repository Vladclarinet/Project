import { NextResponse } from 'next/server';
import { getDb, getPerson } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const db = getDb();
  return NextResponse.json({
    parentChild: db.prepare('SELECT * FROM parent_child').all(),
    spouses: db.prepare('SELECT * FROM spouses').all(),
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const db = getDb();
    if (body.type === 'parent_child') {
      const parentId = Number(body.parentId);
      const childId = Number(body.childId);
      if (parentId === childId) return NextResponse.json({ error: 'Нельзя связать человека с собой' }, { status: 400 });
      if (!getPerson(parentId) || !getPerson(childId)) return NextResponse.json({ error: 'Человек не найден' }, { status: 404 });
      db.prepare('INSERT OR IGNORE INTO parent_child (parent_id, child_id) VALUES (?, ?)').run(parentId, childId);
      return NextResponse.json({ ok: true }, { status: 201 });
    }
    if (body.type === 'spouse') {
      const a = Number(body.personA);
      const b = Number(body.personB);
      if (a === b) return NextResponse.json({ error: 'Нельзя связать человека с собой' }, { status: 400 });
      if (!getPerson(a) || !getPerson(b)) return NextResponse.json({ error: 'Человек не найден' }, { status: 404 });
      db.prepare('INSERT OR IGNORE INTO spouses (person_a, person_b) VALUES (?, ?)').run(a, b);
      return NextResponse.json({ ok: true }, { status: 201 });
    }
    return NextResponse.json({ error: 'Неизвестный тип связи' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await request.json();
    const db = getDb();
    if (body.type === 'parent_child') {
      db.prepare('DELETE FROM parent_child WHERE parent_id = ? AND child_id = ?').run(Number(body.parentId), Number(body.childId));
      return NextResponse.json({ ok: true });
    }
    if (body.type === 'spouse') {
      db.prepare('DELETE FROM spouses WHERE (person_a = ? AND person_b = ?) OR (person_a = ? AND person_b = ?)')
        .run(Number(body.personA), Number(body.personB), Number(body.personB), Number(body.personA));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: 'Неизвестный тип связи' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
