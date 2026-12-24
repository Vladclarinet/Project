import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDb, getPerson, getFamilyData } from '@/lib/db';
import { getProgband, parentsOf, childrenOf, spousesOf, kinshipMap } from '@/lib/family';
import { fullName, formatDate, initials, confirmationLabels, kinshipLabel, yearOf } from '@/lib/utils';
import PersonEditor from '@/components/PersonEditor';
import SourcesManager from '@/components/SourcesManager';

export const metadata: Metadata = { title: 'Карточка человека' };
export const dynamic = 'force-dynamic';

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const person = getPerson(Number(id));
  if (!person) notFound();

  const data = getFamilyData();
  const db = getDb();
  const parents = parentsOf(data, person.id);
  const children = childrenOf(data, person.id);
  const spouses = spousesOf(data, person.id);
  const sources = db.prepare('SELECT * FROM sources WHERE person_id = ? ORDER BY id DESC').all(person.id) as typeof data.sources;
  const places = db.prepare('SELECT * FROM places WHERE person_id = ?').all(person.id) as typeof data.places;

  const proband = getProgband(data);
  const kin = proband ? kinshipMap(data, proband.id).get(person.id) : undefined;
  const isProband = proband?.id === person.id;

  const birthYear = yearOf(person.birth_date);
  const deathYear = yearOf(person.death_date);
  const eraEvents = data.historicalEvents.filter((e) => e.date.startsWith(birthYear || deathYear || '___'));

  return (
    <div className="container page">
      <p className="no-print"><Link href="/tree">← К семейному древу</Link></p>

      <div className="card">
        <div className="person-header">
          <div className="person-avatar">
            {person.photo_file ? <img src={`/api/files/${person.photo_file}`} alt={fullName(person)} /> : initials(person)}
          </div>
          <div>
            <h1 className="page-title mt-0" style={{ marginBottom: 6 }}>{fullName(person)}</h1>
            <div className="flex">
              <span className={`badge badge-${person.confirmation}`}>{confirmationLabels[person.confirmation]}</span>
              {isProband && <span className="badge badge-branch">Пробанд</span>}
              {person.is_placeholder === 1 && <span className="badge badge-unknown">Неисследованная ветвь</span>}
              {kin && !isProband && <span className="badge badge-branch">{kinshipLabel(kin.distance, person.sex, kin.direction)} Лидии Александровны</span>}
            </div>
          </div>
        </div>

        {person.is_placeholder === 1 && (
          <div className="notice notice-warn">
            Это место для неизвестного предка. Когда появятся документированные сведения,
            откройте редактирование и заполните реальные данные — не гадайте и не объединяйте
            людей по совпадению имени или фамилии.
          </div>
        )}

        <dl className="facts mt-2">
          <dt>Дата рождения</dt><dd>{person.birth_date ? formatDate(person.birth_date) : 'Не установлено'}</dd>
          <dt>Место рождения</dt><dd>{person.birth_place || 'Не установлено'}</dd>
          <dt>Дата смерти</dt><dd>{person.death_date ? formatDate(person.death_date) : 'Не установлено'}</dd>
          <dt>Место смерти</dt><dd>{person.death_place || 'Не установлено'}</dd>
          <dt>Профессия</dt><dd>{person.occupation || 'Не установлено'}</dd>
        </dl>

        {person.biography && (
          <>
            <h3>Биография</h3>
            <p style={{ whiteSpace: 'pre-line' }}>{person.biography}</p>
          </>
        )}

        {person.notes && (
          <>
            <h3>Заметки исследователя</h3>
            <p className="muted" style={{ whiteSpace: 'pre-line' }}>{person.notes}</p>
          </>
        )}
      </div>

      <div className="grid-3 mt-2">
        <div className="card">
          <h3>Родители</h3>
          {parents.length === 0 ? <p className="muted small">Не установлено</p> : (
            <ul>{parents.map((p) => <li key={p.id}><Link href={`/person/${p.id}`}>{fullName(p)}</Link></li>)}</ul>
          )}
        </div>
        <div className="card">
          <h3>Супруг(а)</h3>
          {spouses.length === 0 ? <p className="muted small">Не установлено</p> : (
            <ul>{spouses.map((p) => <li key={p.id}><Link href={`/person/${p.id}`}>{fullName(p)}</Link></li>)}</ul>
          )}
        </div>
        <div className="card">
          <h3>Дети</h3>
          {children.length === 0 ? <p className="muted small">Не установлено</p> : (
            <ul>{children.map((p) => <li key={p.id}><Link href={`/person/${p.id}`}>{fullName(p)}</Link></li>)}</ul>
          )}
        </div>
      </div>

      {(person.birth_place || person.death_place || places.length > 0) && (
        <>
          <h2 className="section-title">Места и перемещения</h2>
          <div className="card">
            <ul>
              {person.birth_place && <li>Рождение: {person.birth_place} {places.length > 0 && <Link href="/places" className="small">· на карте</Link>}</li>}
              {places.filter((pl) => pl.event_type === 'residence').map((pl) => <li key={pl.id}>Проживание: {pl.name}</li>)}
              {person.death_place && <li>Смерть: {person.death_place}</li>}
            </ul>
            <p className="small muted">Маршруты отображаются на карте только при документальном подтверждении или явной пометке «гипотеза».</p>
          </div>
        </>
      )}

      {eraEvents.length > 0 && (
        <>
          <h2 className="section-title">Исторический контекст эпохи</h2>
          <div className="card">
            <p className="small muted">Общие исторические события эпохи; они не являются семейными фактами.</p>
            <ul>
              {eraEvents.map((e) => (
                <li key={e.id}><strong>{e.date}</strong> — {e.title}. <span className="muted small">{e.description}</span></li>
              ))}
            </ul>
          </div>
        </>
      )}

      <h2 className="section-title">Источники и подтверждения</h2>
      <SourcesManager personId={person.id} initialSources={sources} />

      <h2 className="section-title no-print">Редактирование</h2>
      <div className="no-print">
        <PersonEditor
          person={person}
          allPersons={data.persons.filter((p) => p.id !== person.id)}
          initialParents={parents.map((p) => p.id)}
          initialChildren={children.map((p) => p.id)}
          initialSpouses={spouses.map((p) => p.id)}
        />
      </div>
    </div>
  );
}
