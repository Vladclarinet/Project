import type { Metadata } from 'next';
import Link from 'next/link';
import { getFamilyData } from '@/lib/db';
import { fullName } from '@/lib/utils';
import PlaceMapLoader from '@/components/PlaceMapLoader';

export const metadata: Metadata = { title: 'Карта семьи' };
export const dynamic = 'force-dynamic';

const eventLabels: Record<string, string> = { birth: 'Рождение', residence: 'Проживание', death: 'Смерть' };

export default function PlacesPage() {
  const data = getFamilyData();
  const places = data.places.map((pl) => {
    const person = data.persons.find((p) => p.id === pl.person_id);
    return {
      ...pl,
      personName: person ? fullName(person) : '',
      personId: person?.id || null,
    };
  });

  return (
    <div className="container page">
      <h1 className="page-title">Историческая карта семьи</h1>
      <p className="page-subtitle">
        Места рождения, проживания и смерти предков. Маршруты и миграции отображаются только
        при документальном подтверждении или явной пометке «гипотеза». Исторические границы
        государств будут добавлены по мере появления источников.
      </p>

      <div className="map-box" style={{ height: 480 }}>
        <PlaceMapLoader places={places} />
      </div>

      <h2 className="section-title">Известные места</h2>
      <div className="card">
        {places.length === 0 ? (
          <p className="muted">Мест пока нет. Они появятся здесь, когда в карточках людей появятся документированные места событий.</p>
        ) : (
          <table className="table">
            <thead><tr><th>Место</th><th>Событие</th><th>Человек</th><th>Комментарий</th></tr></thead>
            <tbody>
              {places.map((pl) => (
                <tr key={pl.id}>
                  <td><strong>{pl.name}</strong></td>
                  <td>{eventLabels[pl.event_type] || pl.event_type}</td>
                  <td>{pl.personId ? <Link href={`/person/${pl.personId}`}>{pl.personName}</Link> : '—'}</td>
                  <td className="small muted">{pl.note || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="notice notice-info">
        Карта использует открытые тайлы OpenStreetMap. Для добавления новых мест заполните поля
        «Место рождения / смерти» в карточке человека и добавьте источник — координаты добавит исследователь.
      </div>
    </div>
  );
}
