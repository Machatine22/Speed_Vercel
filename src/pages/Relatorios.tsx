import { Calendar, Download, Activity } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import html2pdf from 'html2pdf.js';
import ErrorNotice, { errorMessage } from '../components/ErrorNotice';
import { getInfractions, getPendingReviewCount } from '../lib/db';
import type { Infraction } from '../lib/supabase';
import { fmtNum, getSeverity, parseRegisto } from '../lib/format';

type Period = 'semana' | 'mes' | 'trimestre' | 'ano';

function periodStart(period: Period): Date {
  const now = new Date();
  if (period === 'semana') return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  if (period === 'mes') return new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === 'trimestre') return new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
  return new Date(now.getFullYear(), 0, 1);
}

const average = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);

export default function Relatorios() {
  const [selectedPeriod, setSelectedPeriod] = useState<Period>('mes');
  const [infractions, setInfractions] = useState<Infraction[]>([]);
  const [pendingReviews, setPendingReviews] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [list, pending] = await Promise.all([getInfractions({ limit: 5000 }), getPendingReviewCount()]);
        setInfractions(list);
        setPendingReviews(pending);
        setError(null);
      } catch (err) {
        console.error('Failed to load report data:', err);
        setError(errorMessage(err));
      }
    };
    load();
  }, []);

  const exportToPDF = () => {
    const element = document.getElementById('relatorio-export');
    if (!element) return;

    const opt = {
      margin: 10,
      filename: `relatorio-${new Date().toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { orientation: 'portrait' as const, unit: 'mm', format: 'a4' },
    };

    html2pdf().set(opt).from(element).save();
  };

  const start = periodStart(selectedPeriod);
  const hasDates = infractions.some((i) => parseRegisto(i.registeredAt).ts);

  const report = useMemo(() => {
    const inPeriod = hasDates
      ? infractions.filter((i) => {
          const ts = parseRegisto(i.registeredAt).ts;
          return ts != null && ts >= start;
        })
      : infractions;

    const speeds = inPeriod.map((i) => i.speed).filter((s): s is number => s != null);
    const confidences = inPeriod.map((i) => i.confidence).filter((c): c is number => c != null);
    const count = (sev: string) => inPeriod.filter((i) => getSeverity(i.speed, i.speedLimit) === sev).length;

    // Last 6 months
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, k) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - k), 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString('pt-PT', { month: 'short' }), total: 0 };
    });
    for (const i of infractions) {
      const ts = parseRegisto(i.registeredAt).ts;
      if (!ts) continue;
      const m = months.find((x) => x.key === `${ts.getFullYear()}-${ts.getMonth()}`);
      if (m) m.total += 1;
    }

    // Per camera
    const byCamera = new Map<string, { location: string; total: number; critical: number }>();
    for (const i of inPeriod) {
      const entry = byCamera.get(i.cameraId) ?? { location: i.location || i.cameraName || '—', total: 0, critical: 0 };
      entry.total += 1;
      if (getSeverity(i.speed, i.speedLimit) === 'critica') entry.critical += 1;
      byCamera.set(i.cameraId, entry);
    }
    const topLocations = [...byCamera.values()].sort((a, b) => b.total - a.total).slice(0, 5);

    return {
      total: inPeriod.length,
      avgSpeed: average(speeds),
      critical: count('critica'),
      warning: count('aviso'),
      light: count('leve'),
      avgConfidence: average(confidences),
      months,
      topLocations,
    };
  }, [infractions, hasDates, start]);

  const maxMonth = Math.max(1, ...report.months.map((m) => m.total));
  const severityRows = [
    { type: 'Crítica (>30 km/h)', count: report.critical },
    { type: 'Aviso (10-30 km/h)', count: report.warning },
    { type: 'Leve (≤10 km/h)', count: report.light },
  ].map((row) => ({ ...row, percentage: report.total > 0 ? Math.round((row.count / report.total) * 100) : 0 }));

  const ReportCard = ({ title, value, subtitle }: { title: string; value: string | number; subtitle?: string }) => (
    <div className="bg-white rounded-lg p-6 border border-neutral-200">
      <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-2">{title}</p>
      <h3 className="text-3xl font-serif font-bold text-neutral-900">{value}</h3>
      {subtitle && <p className="text-xs text-neutral-500 mt-1">{subtitle}</p>}
    </div>
  );

  return (
    <div className="p-8 space-y-6" id="relatorio-export">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif font-bold text-neutral-900">Relatórios</h1>
          <p className="text-neutral-500 mt-1">Análise e estatísticas do sistema de deteção</p>
        </div>
        <div className="flex gap-3">
          <div className="flex items-center gap-2 px-4 py-2.5 bg-white border border-neutral-300 rounded">
            <Calendar size={16} className="text-neutral-500" />
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value as Period)}
              className="bg-transparent focus:outline-none font-medium text-neutral-700 text-sm"
            >
              <option value="semana">Última Semana</option>
              <option value="mes">Este Mês</option>
              <option value="trimestre">Este Trimestre</option>
              <option value="ano">Este Ano</option>
            </select>
          </div>
          <button
            onClick={exportToPDF}
            className="flex items-center gap-2 px-5 py-2.5 bg-neutral-900 text-white rounded hover:bg-neutral-700 transition-colors font-medium text-sm"
          >
            <Download size={18} />
            Gerar PDF
          </button>
        </div>
      </div>

      <ErrorNotice message={error} />

      {!error && infractions.length > 0 && !hasDates && (
        <div className="p-4 bg-neutral-100 border border-neutral-300 rounded text-sm text-neutral-700">
          A coluna DATA_REGISTRO só guarda a hora (tipo timetz), por isso o filtro de período e a tendência mensal não
          podem ser calculados. Converta-a para timestamptz na base de dados.
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <ReportCard title="Total de Infrações" value={report.total.toLocaleString('pt-PT')} subtitle="Período selecionado" />
        <ReportCard title="Velocidade Média" value={`${fmtNum(report.avgSpeed)} km/h`} subtitle="Velocidades detetadas" />
        <ReportCard title="Infrações Críticas" value={report.critical} subtitle="Excesso >30 km/h" />
        <ReportCard title="Revisões Pendentes" value={pendingReviews} subtitle="Matrículas por rever" />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trend */}
        <div className="bg-white rounded-lg border border-neutral-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-serif font-bold text-neutral-900">Tendência Mensal</h3>
              <p className="text-sm text-neutral-500 mt-0.5">Infrações dos últimos 6 meses</p>
            </div>
            <Activity size={20} className="text-neutral-400" />
          </div>

          <div className="space-y-5">
            {report.months.map((item) => (
              <div key={item.key}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium text-neutral-700 capitalize">{item.label}</span>
                  <span className="text-sm font-semibold text-neutral-900">{item.total}</span>
                </div>
                <div className="w-full bg-neutral-100 rounded-full h-2 overflow-hidden">
                  <div className="bg-neutral-800 h-full rounded-full" style={{ width: `${(item.total / maxMonth) * 100}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Severity Distribution */}
        <div className="bg-white rounded-lg border border-neutral-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-serif font-bold text-neutral-900">Distribuição de Infrações</h3>
              <p className="text-sm text-neutral-500 mt-0.5">Por gravidade</p>
            </div>
            <Activity size={20} className="text-neutral-400" />
          </div>

          <div className="space-y-4">
            {severityRows.map((item) => (
              <div key={item.type}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium text-neutral-700">{item.type}</span>
                  <span className="text-sm font-semibold text-neutral-900">{item.percentage}%</span>
                </div>
                <div className="w-full bg-neutral-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.percentage > 50 ? 'bg-neutral-800' : 'bg-neutral-400'}`}
                    style={{ width: `${item.percentage}%` }}
                  ></div>
                </div>
                <div className="text-xs text-neutral-500 mt-1">{item.count} infrações</div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-6 border-t border-neutral-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-600">Total de Infrações:</span>
              <span className="text-lg font-serif font-bold text-neutral-900">{report.total.toLocaleString('pt-PT')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Locations */}
      <div className="bg-white rounded-lg border border-neutral-200 p-6">
        <div className="mb-6">
          <h3 className="text-lg font-serif font-bold text-neutral-900">Localizações com Maior Atividade</h3>
          <p className="text-sm text-neutral-500 mt-0.5">Câmaras com mais infrações</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200">
                <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Localização</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Infrações</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Críticas</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Taxa</th>
              </tr>
            </thead>
            <tbody>
              {report.topLocations.map((item, index) => {
                const rate = item.total > 0 ? (item.critical / item.total) * 100 : 0;
                return (
                  <tr key={item.location + index} className={`border-b border-neutral-100 hover:bg-neutral-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-neutral-50/50'}`}>
                    <td className="px-6 py-3.5">
                      <span className="text-sm font-medium text-neutral-900">{item.location}</span>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="text-sm font-semibold text-neutral-900">{item.total.toLocaleString('pt-PT')}</span>
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-neutral-900">{item.critical}</span>
                        <div className="w-16 bg-neutral-100 rounded-full h-1.5">
                          <div className="bg-neutral-700 h-full rounded-full" style={{ width: `${rate}%` }}></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="text-sm font-semibold text-neutral-900">{rate.toFixed(1)}%</span>
                    </td>
                  </tr>
                );
              })}
              {report.topLocations.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-sm text-neutral-500">
                    Sem infrações no período selecionado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Footer */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg border border-neutral-200 p-6">
          <h4 className="font-serif font-bold text-neutral-900 mb-3">Período de Relatório</h4>
          <p className="text-sm text-neutral-600 mb-1.5">
            <strong>De:</strong> {hasDates ? start.toLocaleDateString('pt-PT') : '—'}
          </p>
          <p className="text-sm text-neutral-600">
            <strong>Até:</strong> {new Date().toLocaleDateString('pt-PT')}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-neutral-200 p-6">
          <h4 className="font-serif font-bold text-neutral-900 mb-3">Avisos</h4>
          <p className="text-3xl font-serif font-bold text-neutral-900 mb-2">{report.warning}</p>
          <p className="text-sm text-neutral-500">Excesso 10-30 km/h</p>
        </div>

        <div className="bg-neutral-900 rounded-lg p-6">
          <h4 className="font-serif font-bold text-white mb-3">Confiança Média</h4>
          <p className="text-3xl font-serif font-bold text-white mb-2">
            {report.avgConfidence == null ? '—' : `${(report.avgConfidence * 100).toFixed(1)}%`}
          </p>
          <p className="text-sm text-neutral-400">Leitura de matrículas</p>
        </div>
      </div>
    </div>
  );
}
