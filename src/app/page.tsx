import Link from 'next/link';
import { getFamilyData } from '@/lib/db';
import { getProgband, parentsOf, branchMap, kinshipMap } from '@/lib/family';
import { fullName, formatDate, initials, confirmationLabels, kinshipLabel } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const data = getFamilyData();
  const proband = getProgband(data);
  const realPersons = data.persons.filter((p) => !p.is_placeholder);
  const placeholders = data.persons.filter((p) => p.is_placeholder);
  const confirmedCount = data.sources.filter((s) => s.credibility === 'confirmed').length;
  const branches = proband ? branchMap(data, proband.id) : new Map();
  const kinship = proband ? kinshipMap(data, proband.id) : new Map();
  const fatherLine = proband ? parentsOf(data, proband.id).filter((p) => branches.get(p.id) === 'father') : [];
  const motherLine = proband ? parentsOf(data, proband.id).filter((p) => branches.get(p.id) === 'mother') : [];

  return (
    <div className="container page">
      <section className="hero">
        <div className="eyebrow">Цифровой музей семьи</div>
        <h1>История семьи Резниковых и Шахтер</h1>
        <p>
          Интерактивный семейный архив: древо предков, карточки людей, архивные источники,
          карта семейных мест и хронология. Каждая запись хранит уровень подтверждения,
          а неизвестные ветви ждут документального исследования.
        </p>
        <div className="btn-row">
          <Link href="/tree" className="btn btn-gold">Открыть семейное древо</Link>
          <Link href="/book" className="btn btn-outline" style={{ color: 'var(--gold-300)', borderColor: 'var(--gold-500)' }}>
            Семейная книга
          </Link>
          <Link href="/research" className="btn btn-outline" style={{ color: 'var(--gold-300)', borderColor: 'var(--gold-500)' }}>
            Исследовать архивы
          </Link>
        </div>
      </section>

      {proband && (
        <>
          <h2 className="section-title">Основной человек древа</h2>
          <div className="card person-header">
            <div className="person-avatar">
              {proband.photo_file ? <img src={`/api/files/${proband.photo_file}`} alt={fullName(proband)} /> : initials(proband)}
            </div>
            <div>
              <h3 className="mt-0" style={{ marginBottom: 4 }}>{fullName(proband)}</h3>
              <div className="flex">
                <span className={`badge badge-${proband.confirmation}`}>{confirmationLabels[proband.confirmation]}</span>
                <span className="badge badge-branch">Пробанд</span>
              </div>
              <p className="muted small" style={{ marginBottom: 4 }}>
                {proband.birth_date ? `Родилась: ${formatDate(proband.birth_date)}` : 'Дата рождения не установлена'}
                {proband.birth_place ? ` · ${proband.birth_place}` : ''}
              </p>
              <Link href={`/person/${proband.id}`} className="small">Полная карточка →</Link>
            </div>
          </div>

          <div className="grid-4 mt-2">
            <div className="card"><div className="text-gold" style={{ fontSize: 30, fontFamily: 'var(--font-serif)' }}>{realPersons.length}</div><div className="small muted">известных людей</div></div>
            <div className="card"><div className="text-gold" style={{ fontSize: 30, fontFamily: 'var(--font-serif)' }}>{placeholders.length}</div><div className="small muted">неисследованных ветвей</div></div>
            <div className="card"><div className="text-gold" style={{ fontSize: 30, fontFamily: 'var(--font-serif)' }}>{data.sources.length}</div><div className="small muted">источников и свидетельств</div></div>
            <div className="card"><div className="text-gold" style={{ fontSize: 30, fontFamily: 'var(--font-serif)' }}>{confirmedCount}</div><div className="small muted">подтверждено документами</div></div>
          </div>

          <h2 className="section-title">Две линии рода</h2>
          <div className="grid-2">
            <div className="card">
              <h3>Отцовская линия — Резниковы</h3>
              {fatherLine.length > 0 ? (
                <ul>
                  {fatherLine.map((p) => (
                    <li key={p.id}>
                      <Link href={`/person/${p.id}`}>{fullName(p)}</Link>
                      {kinship.get(p.id) && <span className="muted small"> — {kinshipLabel(kinship.get(p.id)!.distance, p.sex, kinship.get(p.id)!.direction)}</span>}
                    </li>
                  ))}
                </ul>
              ) : <p className="muted">Ветка не заполнена.</p>}
              <p className="small muted">Предки по отцовской линии пока не исследованы и ожидают архивного поиска.</p>
              <Link href="/tree" className="btn btn-green btn-sm">Смотреть ветвь в древе</Link>
            </div>
            <div className="card">
              <h3>Материнская линия — Шахтер</h3>
              {motherLine.length > 0 ? (
                <ul>
                  {motherLine.map((p) => (
                    <li key={p.id}>
                      <Link href={`/person/${p.id}`}>{fullName(p)}</Link>
                      {kinship.get(p.id) && <span className="muted small"> — {kinshipLabel(kinship.get(p.id)!.distance, p.sex, kinship.get(p.id)!.direction)}</span>}
                    </li>
                  ))}
                </ul>
              ) : <p className="muted">Ветка не заполнена.</p>}
              <p className="small muted">Предки по материнской линии ожидают документального подтверждения.</p>
              <Link href="/tree" className="btn btn-green btn-sm">Смотреть ветвь в древе</Link>
            </div>
          </div>
        </>
      )}

      <h2 className="section-title">Уровни подтверждения</h2>
      <div className="grid-4">
        <div className="card"><span className="badge badge-confirmed">Подтверждено документом</span><p className="small muted">Есть архивная ссылка: дело, документ, дата.</p></div>
        <div className="card"><span className="badge badge-family">Со слов семьи</span><p className="small muted">Устные семейные сведения, требующие проверки.</p></div>
        <div className="card"><span className="badge badge-hypothesis">Гипотеза</span><p className="small muted">Версия исследователя, не являющаяся фактом.</p></div>
        <div className="card"><span className="badge badge-unknown">Не установлено</span><p className="small muted">Сведения отсутствуют — поля не заполняются предположениями.</p></div>
      </div>

      <h2 className="section-title">Последние источники</h2>
      <div className="card">
        {data.sources.length === 0 ? <p className="muted">Источников пока нет.</p> : (
          <table className="table">
            <thead><tr><th>Источник</th><th>Кому относится</th><th>Уровень</th></tr></thead>
            <tbody>
              {data.sources.slice(0, 6).map((s) => (
                <tr key={s.id}>
                  <td>{s.title}{s.archive ? <div className="small muted">{s.archive}</div> : null}</td>
                  <td>
                    {s.person_id
                      ? (() => {
                          const p = data.persons.find((x) => x.id === s.person_id);
                          return p ? <Link href={`/person/${p.id}`}>{fullName(p)}</Link> : '—';
                        })()
                      : '—'}
                  </td>
                  <td><span className={`badge badge-${s.credibility}`}>{confirmationLabels[s.credibility]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
