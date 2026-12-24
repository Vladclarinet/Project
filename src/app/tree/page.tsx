import type { Metadata } from 'next';
import { getFamilyData } from '@/lib/db';
import { getProgband } from '@/lib/family';
import TreeVisualization from '@/components/TreeVisualization';

export const metadata: Metadata = { title: 'Семейное древо' };
export const dynamic = 'force-dynamic';

export default function TreePage() {
  const data = getFamilyData();
  const proband = getProgband(data);
  return (
    <div className="container page">
      <h1 className="page-title">Интерактивное семейное древо</h1>
      <p className="page-subtitle">
        Прямые предки с пробанда (внизу) до самых ранних найденных поколений — до 19 уровней.
        Колесо мыши — масштаб, перетаскивание фона — перемещение, нажатие на карточку — подробная страница человека.
      </p>
      {proband ? (
        <TreeVisualization data={data} rootId={proband.id} />
      ) : (
        <p className="muted">В базе пока нет людей. Добавьте записи на странице «Данные».</p>
      )}
    </div>
  );
}
