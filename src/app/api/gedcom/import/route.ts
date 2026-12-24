import { NextResponse } from 'next/server';
import { getDb, personColumns } from '@/lib/db';
import { parseGedcom, personFromGedcom } from '@/lib/gedcom';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let text = '';
    if (contentType.includes('application/json')) {
      const body = await request.json();
      text = body.gedcom || '';
    } else {
      text = await request.text();
    }
    if (!text.trim()) return NextResponse.json({ error: 'Файл GEDCOM пуст' }, { status: 400 });

    const { persons, links } = parseGedcom(text);
    if (persons.length === 0) return NextResponse.json({ error: 'В файле не найдено записей INDI' }, { status: 400 });

    const db = getDb();
    const idMap: number[] = [];
    const insert = db.transaction(() => {
      const stmt = db.prepare(`
        INSERT INTO persons (${personColumns.join(', ')}, created_at, updated_at)
        VALUES (${personColumns.map(() => '?').join(', ')}, datetime('now'), datetime('now'))
      `);
      for (const p of persons) {
        const data = personFromGedcom(p);
        const result = stmt.run(...personColumns.map((c) => data[c] ?? (c === 'is_placeholder' ? 0 : '')));
        idMap.push(result.lastInsertRowid as number);
      }
      const linkStmt = db.prepare('INSERT OR IGNORE INTO parent_child (parent_id, child_id) VALUES (?, ?)');
      for (const l of links) linkStmt.run(idMap[l.parentIndex], idMap[l.childIndex]);
    });
    insert();
    return NextResponse.json({ imported: persons.length, links: links.length }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
