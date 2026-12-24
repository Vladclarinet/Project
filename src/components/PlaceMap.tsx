'use client';

import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import Link from 'next/link';

export interface MapPlace {
  id: number;
  name: string;
  lat: number;
  lon: number;
  event_type: string;
  note: string;
  personName: string;
  personId: number | null;
}

const eventLabels: Record<string, string> = {
  birth: 'Рождение',
  residence: 'Проживание',
  death: 'Смерть',
};

export default function PlaceMap({ places }: { places: MapPlace[] }) {
  const markerIcon = L.divIcon({
    className: '',
    html: '<div style="width:18px;height:18px;border-radius:50%;background:#c9a227;border:3px solid #14291f;box-shadow:0 1px 4px rgba(0,0,0,0.4)"></div>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });

  const center: [number, number] = places.length > 0
    ? [places.reduce((s, p) => s + p.lat, 0) / places.length, places.reduce((s, p) => s + p.lon, 0) / places.length]
    : [55.7558, 37.6173];
  const zoom = places.length === 1 ? 10 : places.length > 1 ? 4 : 3;

  return (
    <MapContainer center={center} zoom={zoom} scrollWheelZoom className="map-box" style={{ height: '100%' }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {places.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lon]} icon={markerIcon}>
          <Popup>
            <div style={{ fontFamily: 'Georgia, serif' }}>
              <strong>{p.name}</strong>
              <div>{eventLabels[p.event_type] || p.event_type}</div>
              {p.personId && <div><Link href={`/person/${p.personId}`}>{p.personName}</Link></div>}
              {p.note && <div style={{ fontSize: 12, color: '#6f6a58' }}>{p.note}</div>}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
