import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import { LatLngExpression } from 'leaflet';
import L from 'leaflet';
import type { Camera } from '../lib/supabase';

const cameraIcon = L.icon({
  iconUrl: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23171717' width='28' height='28'%3E%3Cpath d='M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z'/%3E%3Ccircle cx='12' cy='13' r='4' fill='white'/%3E%3C/svg%3E`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

const mapCenter: LatLngExpression = [-23.8617, 35.3272];

interface MapPreviewProps {
  cameras: Camera[];
  onViewFullMap?: () => void;
}

export default function MapPreview({ cameras, onViewFullMap }: MapPreviewProps) {
  return (
    <div className="bg-white rounded-lg border border-neutral-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-serif font-bold text-neutral-900">Mapa de Deteções</h3>
          <p className="text-sm text-neutral-500 mt-0.5">Localização geográfica das câmaras</p>
        </div>
        <button
          onClick={onViewFullMap}
          className="text-sm font-medium text-neutral-700 hover:text-neutral-900 border-b border-neutral-300 hover:border-neutral-900 transition-colors"
        >
          Ver mapa completo
        </button>
      </div>
      <div className="w-full h-96 bg-neutral-100 rounded overflow-hidden border border-neutral-200">
        <MapContainer center={mapCenter} zoom={13} className="w-full h-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {cameras
            .filter((c) => c.latitude != null && c.longitude != null)
            .map((camera) => (
              <Marker key={camera.id} position={[camera.latitude as number, camera.longitude as number]} icon={cameraIcon} />
            ))}
        </MapContainer>
      </div>
    </div>
  );
}
