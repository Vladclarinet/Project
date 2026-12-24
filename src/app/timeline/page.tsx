import type { Metadata } from 'next';
import Link from 'next/link';
import { getFamilyData } from '@/lib/db';
import { getProgband, kinshipMap } from '@/lib/family';
import { fullName, formatDate, kinshipLabel } from '@/lib/utils';

export const metadata: Metadata = { title: 'Хронология' };
export const dynamic = 'force-dynamic';

interface TimelineItem {
  date: string;
  title: string;
  description: string;
  personId?: number;
}

export default function TimelinePage() {
  const data = getFamilyData();
  const proband = getProgband(data);
  const kinship = proband ? kinshipMap(data, proband.id) : new Map();

  const familyEvents: TimelineItem[] = [];
  for (const p of data.persons) {
    if (p.is_placeholder) continue;
    const kin = kinship.get(p.id);
    const kinText = kin && proband?.id !== p.id ? ` (${kinshipLabel(kin.distance, p.sex, kin.direction)})` : '';
    if (p.birth_date) {
      familyEvents.push({
        date: p.birth_date,
        title: `Рождение: ${fullName(p)}${kinText}`,
        description: p.birth_place ? `Место: ${p.birth_place}.` : 'Место рождения не установлено.',
        personId: p.id,
      });
    }
    if (p.death_date) {
      familyEvents.push({
        date: p.death_date,
        title: `Смерть: ${fullName(p)}${kinText}`,
        description: p.death_place ? `Место: ${p.death_place}.` : 'Место смерти не установлено.',
        personId: p.id,
      });
    }
  }
  familyEvents.sort((a, b) => a.date.localeCompare(b.date));

  const historyEvents: TimelineItem[] = data.historicalEvents.map((e) => ({
    date: e.date,
    title: e.title,
    description: e.description,
  }));

  const renderDate = (d: string) => (/^\d{4}-\d{2}-\d{2}/.test(d) ? formatDate(d) : d);

  return (
    <div className="container page">
      <h1 className="page-title">Хронология семейной истории</h1>
      <p className="page-subtitle">
        Семейные события (зелёные маркеры) отделены от общих исторических событий (золотые маркеры).
        Новые события появляются по мере документального подтверждения.
      </p>

      <h2 className="section-title">События семьи</h2>
      <div className="card">
        {familyEvents.length === 0 ? <p className="muted">Событий с датами пока нет.</p> : (
          <ul className="timeline">
            {familyEvents.map((e, i) => (
              <li key={i}>
                <div className="t-date">{renderDate(e.date)}</div>
                <div>
                  {e.personId ? <Link href={`/person/${e.personId}`}><strong>{e.title}</strong></Link> : <strong>{e.title}</strong>}
                </div>
                <div className="small muted">{e.description}</div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <h2 className="section-title">Общие исторические события</h2>
      <div className="card">
        <p className="small muted">Эти события не связаны с семьёй напрямую — это исторический фон эпох.</p>
        <ul className="timeline">
          {historyEvents.map((e) => (
            <li key={e.date + e.title} className="event-history">
              <div className="t-date">{renderDate(e.date)}</div>
              <div><strong>{e.title}</strong></div>
              <div className="small muted">{e.description}</div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
