import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { LatLngExpression } from 'leaflet';
import L from 'leaflet';
import { Plus, X, Loader2, AlertCircle } from 'lucide-react';
import { addCamera } from '../lib/db';
import type { Camera } from '../lib/supabase';

const cameraIcon = L.icon({
  iconUrl: `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23171717' width='28' height='28'%3E%3Cpath d='M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z'/%3E%3Ccircle cx='12' cy='13' r='4' fill='white'/%3E%3C/svg%3E`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

const mapCenter: LatLngExpression = [-23.8617, 35.3272];

interface MapsProps {
  cameras: Camera[];
  onCameraClick?: (cameraId: string, cameraName: string) => void;
  onCameraAdded?: (camera: Camera) => void;
}

export default function Maps({ cameras, onCameraClick, onCameraAdded }: MapsProps) {
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', location: '', latitude: '', longitude: '', speedLimit: '', active: true });

  const openForm = () => {
    setForm({ name: '', location: '', latitude: '', longitude: '', speedLimit: '', active: true });
    setError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const lat = parseFloat(form.latitude);
    const lon = parseFloat(form.longitude);
    if (!form.name.trim() || !form.location.trim()) {
      setError('Preencha o nome e a localização.');
      return;
    }
    if (Number.isNaN(lat) || lat < -90 || lat > 90 || Number.isNaN(lon) || lon < -180 || lon > 180) {
      setError('Coordenadas inválidas. Latitude entre -90 e 90, longitude entre -180 e 180.');
      return;
    }

    const speedLimit = parseFloat(form.speedLimit);
    if (Number.isNaN(speedLimit) || speedLimit <= 0) {
      setError('Introduza um limite de velocidade válido.');
      return;
    }

    setSaving(true);
    try {
      const camera = await addCamera({
        name: form.name.trim(),
        location: form.location.trim(),
        latitude: lat,
        longitude: lon,
        speedLimit,
        active: form.active,
      });
      onCameraAdded?.(camera);
      setShowForm(false);
    } catch (err) {
      console.error('Failed to add camera:', err);
      setError('Não foi possível guardar a câmara. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-8 py-6 border-b border-neutral-200 bg-white flex items-center justify-between gap-4 flex-shrink-0">
        <div>
          <h1 className="text-4xl font-serif font-bold text-neutral-900">Mapa de Câmaras</h1>
          <p className="text-neutral-500 mt-1">Localização e estado das câmaras de deteção de excesso de velocidade</p>
        </div>
        <button
          onClick={openForm}
          className="flex items-center gap-2 px-4 py-2.5 bg-neutral-900 text-white font-medium rounded hover:bg-neutral-700 transition-colors flex-shrink-0 text-sm"
        >
          <Plus size={18} />
          <span className="hidden sm:inline">Adicionar Câmara</span>
        </button>
      </div>

      {/* Map Container */}
      <div className="flex-1 flex gap-6 p-6 overflow-hidden min-h-0">
        {/* Map */}
        <div className="flex-1 bg-white rounded-lg shadow-sm overflow-hidden border border-neutral-200 min-h-0">
          <MapContainer center={mapCenter} zoom={14} className="w-full h-full" style={{ height: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {cameras
              .filter((c) => c.latitude != null && c.longitude != null)
              .map((camera) => (
              <Marker
                key={camera.id}
                position={[camera.latitude as number, camera.longitude as number]}
                icon={cameraIcon}
                eventHandlers={{
                  click: () => onCameraClick?.(camera.id, camera.name),
                }}
              >
                <Popup>
                  <div className="w-56">
                    <h3 className="font-serif font-bold text-neutral-900 mb-2">{camera.name}</h3>
                    <div className="space-y-1 text-sm">
                      <p className="text-neutral-600">
                        <span className="font-semibold">Localização:</span> {camera.location}
                      </p>
                      <p className="text-neutral-600">
                        <span className="font-semibold">Limite:</span> {camera.speedLimit != null ? `${camera.speedLimit} km/h` : '—'}
                      </p>
                      <p className="flex items-center gap-2">
                        <span className="font-semibold">Estado:</span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            camera.active
                              ? 'bg-green-50 text-green-700 border border-green-200'
                              : 'bg-neutral-100 text-neutral-700 border border-neutral-200'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${camera.active ? 'bg-green-600' : 'bg-neutral-400'}`}></span>
                          {camera.active ? 'Ativa' : 'Inativa'}
                        </span>
                      </p>
                    </div>
                  </div>
                </Popup>
              </Marker>
              ))}
          </MapContainer>
        </div>

        {/* Sidebar with Camera List */}
        <div className="w-80 bg-white rounded-lg shadow-sm border border-neutral-200 overflow-hidden flex flex-col flex-shrink-0 min-h-0">
          <div className="px-6 py-4 border-b border-neutral-200">
            <h2 className="font-serif font-bold text-neutral-900">Câmaras</h2>
            <p className="text-xs text-neutral-500 mt-1">
              {cameras.filter((c) => c.active).length} de {cameras.length} ativas
            </p>
          </div>
          <div className="flex-1 overflow-y-auto">
            <div className="divide-y divide-neutral-100">
              {cameras.map((camera) => (
                <div
                  key={camera.id}
                  onClick={() => onCameraClick?.(camera.id, camera.name)}
                  className={`px-6 py-4 hover:bg-neutral-50 transition-colors cursor-pointer ${
                    camera.active ? 'border-l-2 border-green-600' : 'border-l-2 border-neutral-200'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-neutral-900 text-sm line-clamp-2">{camera.name}</h3>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium flex-shrink-0 ml-2 ${
                        camera.active
                          ? 'bg-green-50 text-green-700 border border-green-200'
                          : 'bg-neutral-100 text-neutral-600 border border-neutral-200'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${camera.active ? 'bg-green-600' : 'bg-neutral-400'}`}></span>
                      {camera.active ? 'Ativa' : 'Inativa'}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 mb-2">{camera.location}</p>
                  <p className="text-xs text-neutral-500 mb-1">
                    Limite: {camera.speedLimit != null ? `${camera.speedLimit} km/h` : '—'}
                  </p>
                  <p className="text-xs text-neutral-400 font-mono">
                    {camera.latitude != null && camera.longitude != null
                      ? `${camera.latitude.toFixed(5)}, ${camera.longitude.toFixed(5)}`
                      : 'Sem coordenadas'}
                  </p>
                </div>
              ))}
              {cameras.length === 0 && (
                <div className="px-6 py-10 text-center text-sm text-neutral-500">
                  Nenhuma câmara registada. Clique em "Adicionar Câmara" para começar.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add Camera Modal */}
      {showForm && (
        <div
          className="fixed inset-0 bg-neutral-900/60 flex items-center justify-center z-[1000] p-4"
          onClick={() => !saving && setShowForm(false)}
        >
          <div
            className="bg-white rounded-lg shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-200">
              <h3 className="text-lg font-serif font-bold text-neutral-900">Nova Câmara</h3>
              <button
                onClick={() => setShowForm(false)}
                className="p-1.5 hover:bg-neutral-100 rounded transition-colors"
              >
                <X size={20} className="text-neutral-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="flex items-start gap-2 p-3 bg-neutral-100 border border-neutral-300 rounded">
                  <AlertCircle size={16} className="text-neutral-700 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-neutral-800">{error}</p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-600 uppercase tracking-wider mb-1.5">Nome da Câmara</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex: Câmara Avenida 24 de Julho"
                  className="w-full px-4 py-2.5 border border-neutral-300 rounded focus:outline-none focus:border-neutral-900 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 uppercase tracking-wider mb-1.5">Localização</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Ex: Avenida 24 de Julho"
                  className="w-full px-4 py-2.5 border border-neutral-300 rounded focus:outline-none focus:border-neutral-900 transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 uppercase tracking-wider mb-1.5">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={form.latitude}
                    onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                    placeholder="-23.8617"
                    className="w-full px-4 py-2.5 border border-neutral-300 rounded focus:outline-none focus:border-neutral-900 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-600 uppercase tracking-wider mb-1.5">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={form.longitude}
                    onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                    placeholder="35.3272"
                    className="w-full px-4 py-2.5 border border-neutral-300 rounded focus:outline-none focus:border-neutral-900 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 uppercase tracking-wider mb-1.5">Limite de Velocidade (km/h)</label>
                <input
                  type="number"
                  min="1"
                  value={form.speedLimit}
                  onChange={(e) => setForm({ ...form, speedLimit: e.target.value })}
                  placeholder="60"
                  className="w-full px-4 py-2.5 border border-neutral-300 rounded focus:outline-none focus:border-neutral-900 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-600 uppercase tracking-wider mb-1.5">Estado</label>
                <select
                  value={String(form.active)}
                  onChange={(e) => setForm({ ...form, active: e.target.value === 'true' })}
                  className="w-full px-4 py-2.5 border border-neutral-300 rounded focus:outline-none focus:border-neutral-900 transition-colors bg-white"
                >
                  <option value="true">Ativa</option>
                  <option value="false">Inativa</option>
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-neutral-900 text-white font-medium rounded hover:bg-neutral-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {saving ? 'A guardar...' : 'Guardar Câmara'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                  className="px-4 py-2.5 bg-neutral-100 text-neutral-700 font-medium rounded hover:bg-neutral-200 transition-colors disabled:opacity-50 text-sm"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
