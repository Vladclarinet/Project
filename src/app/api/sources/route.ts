import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const sourceFields = ['person_id', 'title', 'archive', 'document_number', 'document_date', 'url', 'event_place', 'credibility', 'comment'] as const;

export async function GET(request: Request) {
  const db = getDb();
  const personId = new URL(request.url).searchParams.get('personId');
  if (personId) {
    return NextResponse.json(db.prepare('SELECT * FROM sources WHERE person_id = ? ORDER BY id DESC').all(Number(personId)));
  }
  return NextResponse.json(db.prepare('SELECT * FROM sources ORDER BY id DESC').all());
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body.title || !String(body.title).trim()) {
      return NextResponse.json({ error: 'Укажите название источника' }, { status: 400 });
    }
    const fields = sourceFields.filter((f) => body[f] !== undefined && body[f] !== null && body[f] !== '');
    const values = fields.map((f) => (f === 'person_id' ? Number(body[f]) : body[f]));
    const db = getDb();
    const result = db.prepare(
      `INSERT INTO sources (${fields.join(', ')}) VALUES (${fields.map(() => '?').join(', ')})`,
    ).run(...values);
    return NextResponse.json({ id: result.lastInsertRowid }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
