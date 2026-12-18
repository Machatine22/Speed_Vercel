import { Car, AlertTriangle, Gauge, Clock } from 'lucide-react';
import { useEffect, useState } from 'react';
import StatCard from '../components/StatCard';
import RecentDetections from '../components/RecentDetections';
import MapPreview from '../components/MapPreview';
import ErrorNotice, { errorMessage } from '../components/ErrorNotice';
import { getCameras, getInfractions, getStatistics, type Statistics } from '../lib/db';
import type { Camera, Infraction } from '../lib/supabase';
import { fmtNum } from '../lib/format';

interface DashboardProps {
  onNavigate?: (page: 'maps') => void;
}

const emptyStats: Statistics = {
  infractionCount: 0,
  criticalViolations: 0,
  warningViolations: 0,
  maxSpeed: 0,
  avgSpeed: 0,
  cameraCount: 0,
  activeCameras: 0,
  pendingReviews: 0,
};

export default function Dashboard({ onNavigate }: DashboardProps) {
  const [infractions, setInfractions] = useState<Infraction[]>([]);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [stats, setStats] = useState<Statistics>(emptyStats);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [recent, statsData, cams] = await Promise.all([
          getInfractions({ limit: 5 }),
          getStatistics(),
          getCameras(),
        ]);
        setInfractions(recent);
        setStats(statsData);
        setCameras(cams);
        setError(null);
      } catch (err) {
        console.error('Failed to load dashboard:', err);
        setError(errorMessage(err));
      }
    };

    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="p-8 space-y-8">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif font-bold text-neutral-900">Dashboard</h1>
          <p className="text-neutral-500 mt-1">Sistema de Deteção de Excesso de Velocidade</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-white rounded border border-neutral-200">
          <Clock size={16} className="text-neutral-400" />
          <span className="text-sm font-medium text-neutral-700">
            {new Date().toLocaleString('pt-PT', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      <ErrorNotice message={error} />

      {/* Key Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Infrações Registadas"
          value={stats.infractionCount.toLocaleString('pt-PT')}
          subtitle="Últimas 24 horas"
          icon={Car}
        />
        <StatCard
          title="Infrações Críticas"
          value={stats.criticalViolations}
          subtitle="Excesso >30 km/h"
          icon={AlertTriangle}
        />
        <StatCard
          title="Avisos"
          value={stats.warningViolations}
          subtitle="Excesso 10-30 km/h"
          icon={AlertTriangle}
        />
        <StatCard
          title="Velocidade Máxima"
          value={`${fmtNum(stats.maxSpeed)} km/h`}
          subtitle="Deteção mais elevada"
          icon={Gauge}
        />
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg border border-neutral-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-serif font-bold text-neutral-900">Câmaras Ativas</h3>
            <div className="w-2 h-2 bg-green-600 rounded-full"></div>
          </div>
          <p className="text-4xl font-serif font-bold text-neutral-900">{stats.activeCameras}/{stats.cameraCount}</p>
          <p className="text-sm text-neutral-500 mt-2">{stats.cameraCount - stats.activeCameras} câmaras inativas</p>
          <div className="mt-4 pt-4 border-t border-neutral-100">
            <div className="flex justify-between text-xs">
              <span className="text-neutral-500">Funcionamento:</span>
              <span className="font-semibold text-neutral-900">
                {stats.cameraCount > 0 ? ((stats.activeCameras / stats.cameraCount) * 100).toFixed(1) : 0}%
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-neutral-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-serif font-bold text-neutral-900">Revisões Pendentes</h3>
            <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
          </div>
          <p className="text-4xl font-serif font-bold text-neutral-900">{stats.pendingReviews}</p>
          <p className="text-sm text-neutral-500 mt-2">Matrículas por rever</p>
        </div>

        <div className="bg-white rounded-lg border border-neutral-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-serif font-bold text-neutral-900">Infrações Críticas</h3>
            <div className="w-2 h-2 bg-red-600 rounded-full"></div>
          </div>
          <p className="text-4xl font-serif font-bold text-neutral-900">{stats.criticalViolations}</p>
          <p className="text-sm text-neutral-500 mt-2">Requer intervenção</p>
          <div className="mt-4 pt-4 border-t border-neutral-100">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-700">
              Velocidade média: {fmtNum(stats.avgSpeed)} km/h
            </div>
          </div>
        </div>
      </div>

      {/* Recent Infractions */}
      <RecentDetections infractions={infractions} />

      {/* Map Preview */}
      <MapPreview cameras={cameras} onViewFullMap={() => onNavigate?.('maps')} />
    </div>
  );
}
