'use client';

import dynamic from 'next/dynamic';
import type { MapPlace } from './PlaceMap';

const PlaceMap = dynamic(() => import('./PlaceMap'), {
  ssr: false,
  loading: () => <div className="map-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Загрузка карты…</div>,
});

export default function PlaceMapLoader({ places }: { places: MapPlace[] }) {
  return <PlaceMap places={places} />;
}
