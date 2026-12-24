import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import type { FamilyData, Person, Source } from './types';

const dataDir = path.join(process.cwd(), 'data');
const uploadsDir = path.join(dataDir, 'uploads');

function ensureDirs() {
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
}

const globalForDb = globalThis as unknown as { familyDb?: Database.Database };

export function getDb(): Database.Database {
  if (globalForDb.familyDb) return globalForDb.familyDb;
  ensureDirs();
  const db = new Database(path.join(dataDir, 'family.db'));
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS persons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      first_name TEXT NOT NULL DEFAULT '',
      last_name TEXT NOT NULL DEFAULT '',
      patronymic TEXT NOT NULL DEFAULT '',
      sex TEXT NOT NULL DEFAULT 'unknown',
      birth_date TEXT NOT NULL DEFAULT '',
      birth_place TEXT NOT NULL DEFAULT '',
      death_date TEXT NOT NULL DEFAULT '',
      death_place TEXT NOT NULL DEFAULT '',
      occupation TEXT NOT NULL DEFAULT '',
      photo_file TEXT NOT NULL DEFAULT '',
      biography TEXT NOT NULL DEFAULT '',
      is_placeholder INTEGER NOT NULL DEFAULT 0,
      confirmation TEXT NOT NULL DEFAULT 'unknown',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS parent_child (
      parent_id INTEGER NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
      child_id INTEGER NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
      PRIMARY KEY (parent_id, child_id)
    );
    CREATE TABLE IF NOT EXISTS spouses (
      person_a INTEGER NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
      person_b INTEGER NOT NULL REFERENCES persons(id) ON DELETE CASCADE,
      PRIMARY KEY (person_a, person_b)
    );
    CREATE TABLE IF NOT EXISTS sources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      person_id INTEGER REFERENCES persons(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      archive TEXT NOT NULL DEFAULT '',
      document_number TEXT NOT NULL DEFAULT '',
      document_date TEXT NOT NULL DEFAULT '',
      url TEXT NOT NULL DEFAULT '',
      event_place TEXT NOT NULL DEFAULT '',
      credibility TEXT NOT NULL DEFAULT 'unverified',
      comment TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS places (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      lat REAL NOT NULL,
      lon REAL NOT NULL,
      person_id INTEGER REFERENCES persons(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL DEFAULT 'birth',
      note TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS historical_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT ''
    );
  `);
  seed(db);
  globalForDb.familyDb = db;
  return db;
}

function seed(db: Database.Database) {
  const count = (db.prepare('SELECT COUNT(*) AS c FROM persons').get() as { c: number }).c;
  if (count > 0) return;

  const insertPerson = db.prepare(`
    INSERT INTO persons (first_name, last_name, patronymic, sex, birth_date, birth_place, is_placeholder, confirmation, notes)
    VALUES (@first_name, @last_name, @patronymic, @sex, @birth_date, @birth_place, @is_placeholder, @confirmation, @notes)
  `);
  const base = {
    first_name: '', last_name: '', patronymic: '', sex: 'unknown',
    birth_date: '', birth_place: '', is_placeholder: 0, confirmation: 'unknown', notes: '',
  };
  const addPerson = (data: Record<string, string | number>) =>
    insertPerson.run({ ...base, ...data }).lastInsertRowid as number;

  const restore = db.transaction(() => {
    const lidiaId = addPerson({
      first_name: 'Лидия', patronymic: 'Александровна', last_name: 'Резникова',
      sex: 'female', birth_date: '1980-04-12', birth_place: 'Москва, СССР',
      confirmation: 'family',
      notes: 'Основной человек семейного древа. Сведения предоставлены владельцем архива.',
    });
    const alexandrId = addPerson({
      first_name: 'Александр', patronymic: 'Иванович', last_name: 'Резников',
      sex: 'male', confirmation: 'family',
      notes: 'Отец Лидии Александровны. Дата и место рождения не установлены.',
    });
    const galinaId = addPerson({
      first_name: 'Галина', patronymic: 'Аркадьевна', last_name: 'Шахтер',
      sex: 'female', confirmation: 'family',
      notes: 'Мать Лидии Александровны. Дата и место рождения не установлены.',
    });

    const ph = (notes: string) => addPerson({
      first_name: 'Информация ожидается', is_placeholder: 1, notes,
    });

    const grandFatherFather = ph('Неизвестный отец Александра Ивановича Резникова — дед Лидии по отцовской линии. Ожидает документального поиска.');
    const grandMotherFather = ph('Неизвестная мать Александра Ивановича Резникова — бабушка Лидии по отцовской линии. Ожидает документального поиска.');
    const grandFatherMother = ph('Неизвестный отец Галины Аркадьевны Шахтер — дед Лидии по материнской линии. Ожидает документального поиска.');
    const grandMotherMother = ph('Неизвестная мать Галины Аркадьевны Шахтер — бабушка Лидии по материнской линии. Ожидает документального поиска.');

    const link = db.prepare('INSERT OR IGNORE INTO parent_child (parent_id, child_id) VALUES (?, ?)');
    link.run(alexandrId, lidiaId);
    link.run(galinaId, lidiaId);
    link.run(grandFatherFather, alexandrId);
    link.run(grandMotherFather, alexandrId);
    link.run(grandFatherMother, galinaId);
    link.run(grandMotherMother, galinaId);

    const insertSource = db.prepare(`
      INSERT INTO sources (person_id, title, archive, credibility, comment)
      VALUES (?, ?, ?, ?, ?)
    `);
    const familyComment = 'Сведения сообщены владельцем семейного архива устно. Документальное подтверждение (метрические книги, ЗАГС, архивные справки) пока ожидается.';
    insertSource.run(lidiaId, 'Устные сведения владельца архива', 'Семейные предания', 'family', `Дата рождения 12.04.1980, Москва. ${familyComment}`);
    insertSource.run(alexandrId, 'Устные сведения владельца архива', 'Семейные предания', 'family', `Имя и отчество: Александр Иванович. ${familyComment}`);
    insertSource.run(galinaId, 'Устные сведения владельца архива', 'Семейные предания', 'family', `Имя и отчество, фамилия: Галина Аркадьевна Шахтер. ${familyComment}`);

    db.prepare(`INSERT INTO places (name, lat, lon, person_id, event_type, note) VALUES (?, ?, ?, ?, ?, ?)`)
      .run('Москва', 55.7558, 37.6173, lidiaId, 'birth', 'Место рождения Лидии Александровны Резниковой (со слов семьи).');

    const insertEvent = db.prepare('INSERT INTO historical_events (date, title, description) VALUES (?, ?, ?)');
    insertEvent.run('1980-07-19', 'XXII летние Олимпийские игры в Москве',
      'Общий исторический фон года рождения Лидии Александровны. Событие не связано с семьёй напрямую.');
    insertEvent.run('1980', 'Москва — столица СССР',
      'На момент рождения Лидии Александровны Москва была столицей Союза ССР. Общий исторический контекст, не семейный факт.');
  });
  restore();
}

export function getFamilyData(): FamilyData {
  const db = getDb();
  return {
    persons: db.prepare('SELECT * FROM persons ORDER BY id').all() as Person[],
    parentChild: db.prepare('SELECT * FROM parent_child').all() as FamilyData['parentChild'],
    spouses: db.prepare('SELECT * FROM spouses').all() as FamilyData['spouses'],
    sources: db.prepare('SELECT * FROM sources ORDER BY id DESC').all() as Source[],
    places: db.prepare('SELECT * FROM places').all() as FamilyData['places'],
    historicalEvents: db.prepare('SELECT * FROM historical_events ORDER BY date').all() as FamilyData['historicalEvents'],
  };
}

export const personColumns = [
  'first_name', 'last_name', 'patronymic', 'sex', 'birth_date', 'birth_place',
  'death_date', 'death_place', 'occupation', 'photo_file', 'biography',
  'is_placeholder', 'confirmation', 'notes',
] as const;

export function createPerson(data: Record<string, unknown>): number {
  const db = getDb();
  const fields = personColumns.filter((c) => data[c] !== undefined);
  const values = fields.map((f) => data[f]);
  const result = db.prepare(
    `INSERT INTO persons (${fields.join(', ')}, created_at, updated_at) VALUES (${fields.map(() => '?').join(', ')}, datetime('now'), datetime('now'))`,
  ).run(...values);
  return result.lastInsertRowid as number;
}

export function updatePerson(id: number, data: Record<string, unknown>): boolean {
  const db = getDb();
  const fields = personColumns.filter((c) => data[c] !== undefined);
  if (fields.length === 0) return false;
  const result = db.prepare(
    `UPDATE persons SET ${fields.map((f) => `${f} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`,
  ).run(...fields.map((f) => data[f]), id);
  return result.changes > 0;
}

export function deletePerson(id: number): boolean {
  const db = getDb();
  return db.prepare('DELETE FROM persons WHERE id = ?').run(id).changes > 0;
}

export function getPerson(id: number): Person | undefined {
  return getDb().prepare('SELECT * FROM persons WHERE id = ?').get(id) as Person | undefined;
}

export function exportBackup(): string {
  return JSON.stringify(getFamilyData(), null, 2);
}

export function importBackup(data: FamilyData): { persons: number; sources: number } {
  const db = getDb();
  if (!data || !Array.isArray(data.persons)) throw new Error('Некорректный формат резервной копии');
  const restore = db.transaction(() => {
    db.exec('DELETE FROM sources; DELETE FROM places; DELETE FROM parent_child; DELETE FROM spouses; DELETE FROM persons;');
    const insertPerson = db.prepare(`
      INSERT INTO persons (id, first_name, last_name, patronymic, sex, birth_date, birth_place, death_date, death_place,
        occupation, photo_file, biography, is_placeholder, confirmation, notes)
      VALUES (@id, @first_name, @last_name, @patronymic, @sex, @birth_date, @birth_place, @death_date, @death_place,
        @occupation, @photo_file, @biography, @is_placeholder, @confirmation, @notes)
    `);
    for (const p of data.persons) insertPerson.run(p);
    const linkPc = db.prepare('INSERT OR IGNORE INTO parent_child (parent_id, child_id) VALUES (?, ?)');
    for (const l of data.parentChild || []) linkPc.run(l.parent_id, l.child_id);
    const linkSp = db.prepare('INSERT OR IGNORE INTO spouses (person_a, person_b) VALUES (?, ?)');
    for (const l of data.spouses || []) linkSp.run(l.person_a, l.person_b);
    const insertSource = db.prepare(`
      INSERT INTO sources (id, person_id, title, archive, document_number, document_date, url, event_place, credibility, comment)
      VALUES (@id, @person_id, @title, @archive, @document_number, @document_date, @url, @event_place, @credibility, @comment)
    `);
    for (const s of data.sources || []) insertSource.run(s);
    const insertPlace = db.prepare('INSERT INTO places (id, name, lat, lon, person_id, event_type, note) VALUES (@id, @name, @lat, @lon, @person_id, @event_type, @note)');
    for (const p of data.places || []) insertPlace.run(p);
  });
  restore();
  return { persons: data.persons.length, sources: (data.sources || []).length };
}

export { uploadsDir };
