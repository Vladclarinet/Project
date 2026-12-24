import type { Metadata } from 'next';
import Link from 'next/link';
import { getFamilyData } from '@/lib/db';
import { fullName } from '@/lib/utils';

export const metadata: Metadata = { title: 'История фамилий' };
export const dynamic = 'force-dynamic';

export default function SurnamesPage() {
  const data = getFamilyData();

  const groups = [
    {
      key: 'reznik',
      title: 'Фамилия Резниковы (Резникова)',
      match: (last: string) => last.toLowerCase().includes('резник'),
      hypotheses: [
        'От профессии: слово «резник» обозначало человека, разделывавшего туши (мясника). Это распространённая версия происхождения фамилий такого типа — гипотеза, требующая архивного подтверждения.',
        'Возможное еврейское происхождение: фамилии на -ов/-ова встречаются и в еврейской среде. Стоит поискать записи в еврейских общинах (JewishGen, метрические книги) — это версия для проверки, а не утверждённый факт.',
        'Форма «Резникова» — женская форма фамилии Резников.',
      ],
      variants: 'Резников, Резникова, Резник (возможные варианты написания для поиска)',
    },
    {
      key: 'shakhtyor',
      title: 'Фамилия Шахтер (Шахтёр)',
      match: (last: string) => last.toLowerCase().includes('шахтер') || last.toLowerCase().includes('шахтёр'),
      hypotheses: [
        'От профессии «шахтёр» — человек, работавший на шахте (добыча угля). Распространённая версия образования фамилий от профессий — гипотеза.',
        'Варианты написания для поиска: Шахтер, Шахтёр, Shakhter, Shakhtyor, Schecter (латиница). Варианты существуют для расширения поиска, это не утверждение о конкретной семье.',
      ],
      variants: 'Шахтер, Шахтёр, Shakhter, Shakhtyor',
    },
  ];

  return (
    <div className="container page">
      <h1 className="page-title">История фамилий</h1>
      <p className="page-subtitle">
        Совпадение фамилии не означает родства. Все версии ниже — общелингвистические гипотезы,
        а не установленные факты о вашей семье. Они будут уточняться по архивным документам.
      </p>

      <div className="notice notice-warn">
        Не объединяйте людей только по совпадению имени или фамилии — нужны документально подтверждённые связи.
      </div>

      {groups.map((g) => {
        const persons = data.persons.filter((p) => !p.is_placeholder && g.match(p.last_name));
        const personIds = persons.map((p) => p.id);
        const sources = data.sources.filter((s) => s.person_id && personIds.includes(s.person_id));
        return (
          <section key={g.key}>
            <h2 className="section-title">{g.title}</h2>
            <div className="grid-2">
              <div className="card">
                <h3>Люди с этой фамилией в архиве</h3>
                {persons.length === 0 ? <p className="muted">Записей нет.</p> : (
                  <ul>
                    {persons.map((p) => (
                      <li key={p.id}>
                        <Link href={`/person/${p.id}`}>{fullName(p)}</Link>
                        {p.birth_date && <span className="muted small"> · {p.birth_date.slice(0, 4)}</span>}
                      </li>
                    ))}
                  </ul>
                )}
                <h4>Возможные варианты написания</h4>
                <p className="small">{g.variants}</p>
                <h4>География распространения</h4>
                <p className="small muted">Не установлена. Будет определена по архивным записям.</p>
              </div>
              <div className="card">
                <h3>Возможные версии происхождения</h3>
                <p className="small muted">Всё ниже — гипотезы общего характера, не факты о семье.</p>
                <ul className="small">
                  {g.hypotheses.map((h, i) => <li key={i} style={{ marginBottom: 8 }}>{h}</li>)}
                </ul>
                <h4>Исторические упоминания</h4>
                <p className="small muted">Пока не найдены. Поиск ведётся через раздел «Исследование».</p>
                <h4>Найденные архивные записи</h4>
                {sources.length === 0 ? <p className="small muted">Архивных документов пока нет.</p> : (
                  <ul className="small">
                    {sources.map((s) => <li key={s.id}>{s.title}{s.archive ? ` — ${s.archive}` : ''}</li>)}
                  </ul>
                )}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
