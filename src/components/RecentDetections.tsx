import { ChevronRight, AlertTriangle, AlertCircle } from 'lucide-react';
import type { Infraction } from '../lib/supabase';
import { fmtNum, getSeverity, parseRegisto } from '../lib/format';

interface RecentDetectionsProps {
  infractions: Infraction[];
}

export default function RecentDetections({ infractions }: RecentDetectionsProps) {
  const getStatusBadge = (speed: number | null, limit: number | null) => {
    const severity = getSeverity(speed, limit);

    if (severity === null) {
      return <span className="text-xs text-neutral-400">—</span>;
    }

    if (severity === 'critica') {
      return (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-50 border border-red-200 rounded-full">
          <AlertTriangle size={12} className="text-red-700" />
          <span className="text-xs font-medium text-red-700">Crítica</span>
        </div>
      );
    } else if (severity === 'aviso') {
      return (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 border border-blue-200 rounded-full">
          <AlertCircle size={12} className="text-blue-700" />
          <span className="text-xs font-medium text-blue-700">Aviso</span>
        </div>
      );
    } else {
      return (
        <div className="inline-flex items-center px-2.5 py-1 bg-green-50 border border-green-200 rounded-full">
          <span className="text-xs font-medium text-green-700">Conforme</span>
        </div>
      );
    }
  };

  return (
    <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
      <div className="px-6 py-5 border-b border-neutral-200">
        <h3 className="text-lg font-serif font-bold text-neutral-900">Infrações Recentes</h3>
        <p className="text-sm text-neutral-500 mt-0.5">Últimos registos do sistema</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-neutral-50 border-b border-neutral-200">
              <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Hora</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Localização</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Matrícula</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Velocidade</th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Estado</th>
              <th className="px-6 py-3 text-center text-xs font-semibold text-neutral-500 uppercase tracking-wider">Ação</th>
            </tr>
          </thead>
          <tbody>
            {infractions.map((infraction, index) => (
              <tr
                key={infraction.id}
                className={`border-b border-neutral-100 hover:bg-neutral-50 transition-colors ${
                  index % 2 === 0 ? 'bg-white' : 'bg-neutral-50/50'
                }`}
              >
                <td className="px-6 py-3.5">
                  <span className="text-sm font-medium text-neutral-900">{parseRegisto(infraction.registeredAt).time}</span>
                </td>
                <td className="px-6 py-3.5">
                  <span className="text-sm text-neutral-600">{infraction.location || '—'}</span>
                </td>
                <td className="px-6 py-3.5">
                  <span className="text-sm font-mono font-medium text-neutral-900 bg-neutral-100 px-2 py-0.5 rounded">
                    {infraction.plate || '—'}
                  </span>
                </td>
                <td className="px-6 py-3.5">
                  <div className="flex items-baseline gap-1">
                    <span className={`text-sm font-bold ${infraction.speed != null && infraction.speedLimit != null && infraction.speed > infraction.speedLimit ? 'text-neutral-900' : 'text-neutral-500'}`}>
                      {fmtNum(infraction.speed)}
                    </span>
                    <span className="text-xs text-neutral-400">km/h</span>
                    <span className="text-xs text-neutral-400">/ {fmtNum(infraction.speedLimit)}</span>
                  </div>
                </td>
                <td className="px-6 py-3.5">
                  {getStatusBadge(infraction.speed, infraction.speedLimit)}
                </td>
                <td className="px-6 py-3.5 text-center">
                  <button className="inline-flex items-center justify-center w-8 h-8 rounded text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-colors">
                    <ChevronRight size={18} />
                  </button>
                </td>
              </tr>
            ))}
            {infractions.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-sm text-neutral-500">
                  Sem infrações registadas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200">
        <button className="inline-flex items-center gap-2 text-sm font-medium text-neutral-700 hover:text-neutral-900 transition-colors">
          Ver Todos os Registos
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
