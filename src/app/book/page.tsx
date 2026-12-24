import type { Metadata } from 'next';
import { getFamilyData } from '@/lib/db';
import { getProgband, kinshipMap } from '@/lib/family';
import { fullName, formatDate, confirmationLabels, kinshipLabel } from '@/lib/utils';
import PrintButton from '@/components/PrintButton';

export const metadata: Metadata = { title: 'Семейная книга' };
export const dynamic = 'force-dynamic';

export default function BookPage() {
  const data = getFamilyData();
  const proband = getProgband(data);
  const kinship = proband ? kinshipMap(data, proband.id) : new Map();

  const treeRows = data.persons
    .filter((p) => kinship.has(p.id))
    .sort((a, b) => (kinship.get(a.id)!.distance - kinship.get(b.id)!.distance) || a.id - b.id);

  const biographies = data.persons.filter((p) => p.biography.trim());
  const withPhotos = data.persons.filter((p) => p.photo_file);
  const familyTimeline = data.persons
    .filter((p) => !p.is_placeholder && (p.birth_date || p.death_date))
    .flatMap((p) => {
      const items: { date: string; text: string }[] = [];
      if (p.birth_date) items.push({ date: p.birth_date, text: `Рождение: ${fullName(p)}${p.birth_place ? ` — ${p.birth_place}` : ''}` });
      if (p.death_date) items.push({ date: p.death_date, text: `Смерть: ${fullName(p)}${p.death_place ? ` — ${p.death_place}` : ''}` });
      return items;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="container page">
      <PrintButton />

      <div className="book-cover">
        <div className="eyebrow" style={{ textTransform: 'uppercase', letterSpacing: '0.2em', fontSize: 12, color: 'var(--gold-400)' }}>
          Цифровое издание семейного архива
        </div>
        <h1>История моей семьи</h1>
        <p style={{ color: 'var(--cream-200)' }}>Резниковы и Шахтер</p>
        {proband && (
          <p className="small" style={{ color: 'var(--gold-300)' }}>
            {fullName(proband)}{proband.birth_date ? ` · род. ${formatDate(proband.birth_date)}` : ''}
          </p>
        )}
      </div>

      <section className="book-section card">
        <h2 className="section-title" style={{ marginTop: 0 }}>1. Семейное древо</h2>
        <table className="table">
          <thead><tr><th>Степень родства</th><th>ФИО</th><th>Рождение</th><th>Подтверждение</th></tr></thead>
          <tbody>
            {treeRows.map((p) => {
              const kin = kinship.get(p.id)!;
              return (
                <tr key={p.id}>
                  <td>{kinshipLabel(kin.distance, p.sex, kin.direction)}</td>
                  <td>{fullName(p)}</td>
                  <td className="small">
                    {p.birth_date ? formatDate(p.birth_date) : 'Не установлено'}
                    {p.birth_place ? `, ${p.birth_place}` : ''}
                  </td>
                  <td><span className={`badge badge-${p.confirmation}`}>{confirmationLabels[p.confirmation]}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="small muted">Полное интерактивное древо — в разделе «Семейное древо».</p>
      </section>

      <section className="book-section card">
        <h2 className="section-title" style={{ marginTop: 0 }}>2. Биографии</h2>
        {biographies.length === 0 ? (
          <p className="muted">Биографии пока не заполнены. Они появятся по мере сбора семейных сведений и документов — без выдуманных фактов.</p>
        ) : (
          biographies.map((p) => (
            <div key={p.id} style={{ marginBottom: 16 }}>
              <h3>{fullName(p)}</h3>
              <p style={{ whiteSpace: 'pre-line' }}>{p.biography}</p>
            </div>
          ))
        )}
        {withPhotos.length > 0 && (
          <div className="flex mt-2">
            {withPhotos.map((p) => (
              <figure key={p.id} style={{ margin: 0, textAlign: 'center' }}>
                <img src={`/api/files/${p.photo_file}`} alt={fullName(p)} style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 8, border: '2px solid var(--gold-500)' }} />
                <figcaption className="small muted">{fullName(p)}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>

      <section className="book-section card">
        <h2 className="section-title" style={{ marginTop: 0 }}>3. История фамилий</h2>
        <h3>Резниковы</h3>
        <p className="small">
          Возможные версии происхождения (гипотезы, требующие архивного подтверждения): от профессии «резник»;
          возможное еврейское происхождение — версия для проверки через JewishGen и метрические книги.
        </p>
        <h3>Шахтер</h3>
        <p className="small">
          Возможная версия (гипотеза): фамилия от профессии «шахтёр». Варианты написания для поиска:
          Шахтер, Шахтёр, Shakhter, Shakhtyor.
        </p>
        <p className="small muted">Совпадение фамилии не означает родства. География и исторические упоминания будут установлены по документам.</p>
      </section>

      <section className="book-section card">
        <h2 className="section-title" style={{ marginTop: 0 }}>4. Карта семейных перемещений</h2>
        {data.places.length === 0 ? <p className="muted">Мест пока не установлено.</p> : (
          <ul>
            {data.places.map((pl) => {
              const person = data.persons.find((p) => p.id === pl.person_id);
              return <li key={pl.id}><strong>{pl.name}</strong> — {pl.event_type === 'birth' ? 'рождение' : pl.event_type === 'death' ? 'смерть' : 'проживание'}{person ? `, ${fullName(person)}` : ''}. {pl.note}</li>;
            })}
          </ul>
        )}
        <p className="small muted">Интерактивная карта — в разделе «Карта семьи». Маршруты добавляются только при документальном подтверждении.</p>
      </section>

      <section className="book-section card">
        <h2 className="section-title" style={{ marginTop: 0 }}>5. Хронология</h2>
        <ul className="timeline">
          {familyTimeline.map((e, i) => (
            <li key={`f${i}`}><div className="t-date">{formatDate(e.date)}</div><div className="small">{e.text}</div></li>
          ))}
          {data.historicalEvents.map((e) => (
            <li key={`h${e.id}`} className="event-history">
              <div className="t-date">{e.date} (исторический фон)</div>
              <div className="small">{e.title}</div>
            </li>
          ))}
        </ul>
      </section>

      <section className="book-section card">
        <h2 className="section-title" style={{ marginTop: 0 }}>6. Список источников</h2>
        <table className="table">
          <thead><tr><th>Источник</th><th>Архив</th><th>Документ</th><th>Достоверность</th></tr></thead>
          <tbody>
            {data.sources.map((s) => (
              <tr key={s.id}>
                <td>{s.title}{s.comment ? <div className="small muted">{s.comment}</div> : null}</td>
                <td className="small">{s.archive || '—'}</td>
                <td className="small">{s.document_number ? `Дело № ${s.document_number}` : '—'}{s.document_date ? <div>{s.document_date}</div> : null}</td>
                <td><span className={`badge badge-${s.credibility}`}>{confirmationLabels[s.credibility]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <PrintButton />
    </div>
  );
}
