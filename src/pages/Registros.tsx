import { Search, Download, ChevronDown, Eye } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import html2pdf from 'html2pdf.js';
import ErrorNotice, { errorMessage } from '../components/ErrorNotice';
import RegistoDetailModal from '../components/RegistoDetailModal';
import { getRegistos } from '../lib/db';
import type { RegistoInfracao } from '../lib/supabase';
import { fmtNum, parseRegisto } from '../lib/format';

interface RegistrosProps {
  initialCameraId?: string;
}

const columns = [
  'ID_INFRACAO',
  'Camera_ID',
  'DATA_REGISTRO',
  'Velocidade',
  'Velocidade_Max',
  'MATRICULA',
  'ESTADO',
  'INDICE_CONF',
  'DETALHES',
] as const;

export default function Registros({ initialCameraId }: RegistrosProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [cameraFilter, setCameraFilter] = useState(initialCameraId || 'todas');
  const [registos, setRegistos] = useState<RegistoInfracao[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<RegistoInfracao | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data = await getRegistos({ limit: 1000 });
        if (!cancelled) {
          setRegistos(data);
          setError(null);
        }
      } catch (err) {
        console.error('Failed to load INFRACOES:', err);
        if (!cancelled) setError(errorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const filteredRegistos = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return registos.filter((reg) => {
      const matchesSearch = !term || [
        reg.ID_INFRACAO,
        reg.Camera_ID,
        reg.MATRICULA,
      ].some((value) => String(value ?? '').toLowerCase().includes(term));
      const matchesStatus = statusFilter === 'todos' ||
        (statusFilter === 'true' && reg.ESTADO === true) ||
        (statusFilter === 'false' && reg.ESTADO === false);
      const matchesCamera = cameraFilter === 'todas' || reg.Camera_ID === cameraFilter;
      return matchesSearch && matchesStatus && matchesCamera;
    });
  }, [registos, searchTerm, statusFilter, cameraFilter]);

  const exportToPDF = () => {
    const element = document.getElementById('registros-table-export');
    if (!element) return;
    html2pdf().set({
      margin: 10,
      filename: `registos-${new Date().toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { orientation: 'landscape' as const, unit: 'mm', format: 'a4' },
    }).from(element).save();
  };

  const formatDate = (value: string | null) => {
    const parsed = parseRegisto(value);
    return parsed.date === '—' ? parsed.time : `${parsed.date} ${parsed.time}`;
  };

  const stateLabel = (value: boolean | null) => {
    if (value === null) return '—';
    return value ? 'Sim' : 'Não';
  };

  const cameraIds = Array.from(new Set(registos.map((r) => r.Camera_ID).filter(Boolean)));

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-serif font-bold text-neutral-900">Registos</h1>
          <p className="text-neutral-500 mt-1">Registos da tabela INFRACOES</p>
        </div>
        <button onClick={exportToPDF} className="flex items-center gap-2 px-5 py-2.5 bg-neutral-900 text-white rounded hover:bg-neutral-700 transition-colors font-medium text-sm">
          <Download size={18} /> Exportar Relatório
        </button>
      </div>

      <ErrorNotice message={error} />

      <div className="bg-white rounded-lg border border-neutral-200 p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1 relative">
            <Search className="absolute left-4 top-3 text-neutral-400" size={18} />
            <input
              type="text"
              placeholder="Pesquisar ID, câmara ou matrícula..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 border border-neutral-300 rounded focus:outline-none focus:border-neutral-900 transition-colors"
            />
          </div>
          <div className="relative">
            <select value={cameraFilter} onChange={(e) => setCameraFilter(e.target.value)} className="w-full px-4 py-2.5 border border-neutral-300 rounded focus:outline-none focus:border-neutral-900 appearance-none bg-white text-sm">
              <option value="todas">Todas as Câmaras (Camera_ID)</option>
              {cameraIds.map((id) => <option key={id} value={id}>{id}</option>)}
            </select>
            <ChevronDown className="absolute right-4 top-3 text-neutral-400 pointer-events-none" size={18} />
          </div>
          <div className="relative">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-4 py-2.5 border border-neutral-300 rounded focus:outline-none focus:border-neutral-900 appearance-none bg-white text-sm">
              <option value="todos">Todos os Estados</option>
              <option value="true">Estado: Sim</option>
              <option value="false">Estado: Não</option>
            </select>
            <ChevronDown className="absolute right-4 top-3 text-neutral-400 pointer-events-none" size={18} />
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t border-neutral-100">
          <div>
            <p className="text-xs text-neutral-500 uppercase tracking-wider">Total de Registos</p>
            <p className="text-2xl font-serif font-bold text-neutral-900">{filteredRegistos.length}</p>
          </div>
          <div>
            <p className="text-xs text-neutral-500 uppercase tracking-wider">Estado: Sim</p>
            <p className="text-2xl font-serif font-bold text-neutral-900">{filteredRegistos.filter((r) => r.ESTADO === true).length}</p>
          </div>
          <div>
            <p className="text-xs text-neutral-500 uppercase tracking-wider">Estado: Não</p>
            <p className="text-2xl font-serif font-bold text-neutral-900">{filteredRegistos.filter((r) => r.ESTADO === false).length}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto" id="registros-table-export">
          <table className="w-full">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-200">
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">ID_INFRACAO</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Camera_ID</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">DATA_REGISTRO</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Velocidade</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Velocidade_Max</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">MATRICULA</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">ESTADO</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">INDICE_CONF</th>
                <th data-html2canvas-ignore="true" className="px-5 py-3 text-left text-xs font-semibold text-neutral-500 uppercase tracking-wider">Detalhes</th>
              </tr>
            </thead>
            <tbody>
              {filteredRegistos.map((reg, index) => (
                <tr key={reg.ID_INFRACAO} className={`border-b border-neutral-100 hover:bg-neutral-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-neutral-50/50'}`}>
                  <td className="px-5 py-3.5 text-sm font-mono text-neutral-900">{reg.ID_INFRACAO || '—'}</td>
                  <td className="px-5 py-3.5 text-sm font-mono text-neutral-700">{reg.Camera_ID || '—'}</td>
                  <td className="px-5 py-3.5 text-sm text-neutral-700 whitespace-nowrap">{formatDate(reg.DATA_REGISTRO)}</td>
                  <td className="px-5 py-3.5 text-sm font-medium text-neutral-900">{fmtNum(reg.Velocidade)}</td>
                  <td className="px-5 py-3.5 text-sm text-neutral-700">{fmtNum(reg.Velocidade_Max)}</td>
                  <td className="px-5 py-3.5 text-sm font-mono font-medium text-neutral-900">{reg.MATRICULA || '—'}</td>
                  <td className="px-5 py-3.5 text-sm text-neutral-700">{stateLabel(reg.ESTADO)}</td>
                  <td className="px-5 py-3.5 text-sm text-neutral-700">{fmtNum(reg.INDICE_CONF, 4)}</td>
                  <td data-html2canvas-ignore="true" className="px-5 py-3.5 text-sm">
                    <button
                      onClick={() => setSelected(reg)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-neutral-300 rounded text-xs font-medium text-neutral-800 hover:bg-neutral-900 hover:text-white hover:border-neutral-900 transition-colors"
                    >
                      <Eye size={14} /> Detalhes
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && filteredRegistos.length === 0 && (
                <tr><td colSpan={columns.length} className="px-6 py-10 text-center text-sm text-neutral-500">Nenhum registo encontrado.</td></tr>
              )}
              {loading && (
                <tr><td colSpan={columns.length} className="px-6 py-10 text-center text-sm text-neutral-500">A carregar…</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200">
          <p className="text-sm text-neutral-600">Mostrando <strong>{filteredRegistos.length}</strong> de <strong>{registos.length}</strong> registos</p>
        </div>
      </div>
      <RegistoDetailModal registo={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
