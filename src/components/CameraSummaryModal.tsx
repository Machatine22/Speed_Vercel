import { X, MapPin, CheckCircle, Clock } from 'lucide-react';

export interface CameraSummary {
  id: string;
  name: string;
  location: string;
  total: number;
  processed: number;
  pending: number;
  inReview: number;
}

interface CameraSummaryModalProps {
  camera: CameraSummary | null;
  isOpen: boolean;
  onClose: () => void;
  onViewDetections: () => void;
}

export default function CameraSummaryModal({
  camera,
  isOpen,
  onClose,
  onViewDetections,
}: CameraSummaryModalProps) {
  if (!isOpen || !camera) return null;

  const statusRows = [
    { label: 'Pendentes', value: camera.pending, icon: Clock, color: 'text-blue-700' },
    { label: 'Processadas', value: camera.processed, icon: CheckCircle, color: 'text-green-700' },
    { label: 'Em revisão', value: camera.inReview, icon: Clock, color: 'text-red-700' },
  ];

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-neutral-900/60 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MapPin size={20} className="text-neutral-500" />
            <h2 className="text-xl font-serif font-bold text-neutral-900">Resumo da Câmara</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-neutral-100 rounded transition-colors"
          >
            <X size={20} className="text-neutral-500" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-6 space-y-6">
          {/* Camera Name */}
          <div className="border-l-2 border-neutral-900 pl-4">
            <p className="text-xs text-neutral-500 font-semibold uppercase tracking-wider">Câmara</p>
            <p className="text-lg font-serif font-bold text-neutral-900 mt-1">{camera.name}</p>
            <p className="text-sm text-neutral-500 mt-0.5">{camera.location}</p>
          </div>

          {/* Total Detections */}
          <div className="bg-neutral-900 rounded p-5">
            <p className="text-xs text-neutral-400 font-semibold uppercase tracking-wider">Total de Infrações</p>
            <p className="text-4xl font-serif font-bold text-white mt-2">{camera.total}</p>
          </div>

          {/* Status Distribution */}
          <div className="space-y-2">
            <p className="text-xs text-neutral-500 font-semibold uppercase tracking-wider mb-3">Distribuição por Estado</p>

            {statusRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between p-3 bg-neutral-50 rounded border border-neutral-200"
              >
                <div className="flex items-center gap-2.5">
                  <row.icon size={16} className={row.color} />
                  <span className="text-sm font-medium text-neutral-700">{row.label}</span>
                </div>
                <span className={`text-lg font-serif font-bold ${row.color}`}>{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 rounded-b-lg flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 border border-neutral-300 text-neutral-700 rounded font-medium hover:bg-neutral-100 transition-colors text-sm"
          >
            Fechar
          </button>
          <button
            onClick={onViewDetections}
            className="flex-1 px-4 py-2.5 bg-neutral-900 text-white rounded font-medium hover:bg-neutral-700 transition-colors text-sm"
          >
            Ver Registos
          </button>
        </div>
      </div>
    </div>
  );
}
