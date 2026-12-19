import { useEffect, useState } from 'react';
import { X, ImageOff, AlertTriangle } from 'lucide-react';
import { getInfractionDetails } from '../lib/db';
import type { InfractionDetails, RegistoInfracao } from '../lib/supabase';
import { fmtNum, fmtPercent, parseRegisto } from '../lib/format';

interface RegistoDetailModalProps {
  registo: RegistoInfracao | null;
  onClose: () => void;
}

/**
 * Severity by excess over the maximum speed (Velocidade - Velocidade_Max):
 *   more than 30 km/h -> Crítica, more than 20 -> Média, more than 10 -> Baixa.
 */
function getSeverity(speed: number | null, max: number | null) {
  if (speed == null || max == null) return { excess: null as number | null, label: '—', style: 'neutral' as const };
  const excess = speed - max;
  if (excess > 30) return { excess, label: 'Crítica', style: 'critical' as const };
  if (excess > 20) return { excess, label: 'Média', style: 'medium' as const };
  if (excess > 10) return { excess, label: 'Baixa', style: 'low' as const };
  return { excess, label: 'Sem gravidade', style: 'neutral' as const };
}

const severityStyles = {
  critical: { box: 'bg-red-50 border-red-200', text: 'text-red-700' },
  medium: { box: 'bg-orange-50 border-orange-200', text: 'text-orange-700' },
  low: { box: 'bg-amber-50 border-amber-200', text: 'text-amber-700' },
  neutral: { box: 'bg-neutral-50 border-neutral-200', text: 'text-neutral-700' },
};

function toNum(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

/** The site runs on https, so a plain http:// image would be blocked by the browser. */
function safeUrl(url: string): string {
  return window.location.protocol === 'https:' ? url.replace(/^http:\/\//i, 'https://') : url;
}

function EvidenceImage({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 h-48 rounded border border-neutral-200 bg-neutral-50 text-neutral-500">
        <ImageOff size={28} />
        <p className="text-xs">Não foi possível abrir a imagem.</p>
        <a href={url} target="_blank" rel="noreferrer" className="text-xs underline text-neutral-700">
          Abrir ligação da imagem
        </a>
        <p className="text-[10px] font-mono px-4 break-all text-center text-neutral-400">{url}</p>
      </div>
    );
  }
  return (
    <div className="rounded overflow-hidden border border-neutral-200 bg-neutral-900">
      <img
        src={safeUrl(url)}
        alt="Imagem da infração"
        className="w-full max-h-80 object-contain"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

function Field({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs text-neutral-500 uppercase font-semibold tracking-wider">{label}</p>
      <p className={`mt-1 text-sm text-neutral-900 break-all ${mono ? 'font-mono' : 'font-medium'}`}>{value}</p>
    </div>
  );
}

export default function RegistoDetailModal({ registo, onClose }: RegistoDetailModalProps) {
  const [details, setDetails] = useState<InfractionDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const id = registo ? String(registo.ID_INFRACAO) : null;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setDetails(null);
    setError(null);
    setLoading(true);
    getInfractionDetails(id)
      .then((d) => { if (!cancelled) setDetails(d); })
      .catch((err) => {
        console.error('Failed to load infraction details:', err);
        if (!cancelled) setError('Não foi possível carregar a imagem e os detalhes.');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

  useEffect(() => {
    if (!registo) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [registo, onClose]);

  if (!registo) return null;

  const speed = toNum(registo.Velocidade);
  const max = toNum(registo.Velocidade_Max);
  const severity = getSeverity(speed, max);
  const styles = severityStyles[severity.style];
  const when = parseRegisto(registo.DATA_REGISTRO);

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-neutral-900/60 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="sticky top-0 bg-white px-6 py-5 flex items-center justify-between border-b border-neutral-200 z-10">
          <div className="flex items-center gap-3">
            <AlertTriangle size={22} className="text-neutral-500" />
            <div>
              <h2 className="text-xl font-serif font-bold text-neutral-900">Detalhes da Infração</h2>
              <p className="text-neutral-500 text-xs mt-0.5 font-mono break-all">ID: {registo.ID_INFRACAO}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-neutral-100 rounded transition-colors" aria-label="Fechar">
            <X size={22} className="text-neutral-500" />
          </button>
        </div>

        <div className="px-6 py-6 space-y-6">
          {/* Image(s) */}
          <div className="space-y-3">
            <h3 className="font-serif font-bold text-neutral-900 text-sm uppercase tracking-wider">Imagem da Infração</h3>
            {loading && <p className="text-sm text-neutral-500">A carregar imagem…</p>}
            {error && <p className="text-sm text-red-700">{error}</p>}
            {details && details.images.length > 0 && details.images.map((url) => <EvidenceImage key={url} url={url} />)}
            {details && details.images.length === 0 && (
              <div className="flex flex-col items-center justify-center gap-2 h-32 rounded border border-neutral-200 bg-neutral-50 text-neutral-500">
                <ImageOff size={24} />
                <p className="text-xs">Sem imagem associada a esta infração.</p>
              </div>
            )}
          </div>

          {/* Severity */}
          <div className={`rounded p-4 border ${styles.box}`}>
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Gravidade</p>
            <p className={`text-2xl font-serif font-bold mt-1 ${styles.text}`}>{severity.label}</p>
            <p className="text-xs text-neutral-500 mt-1">
              {severity.excess == null
                ? 'Sem dados de velocidade suficientes.'
                : `Excesso de ${fmtNum(severity.excess)} km/h acima da velocidade máxima.`}
            </p>
          </div>

          {/* Speed analysis */}
          <div className="bg-neutral-50 rounded p-4 border border-neutral-200">
            <h3 className="font-serif font-bold text-neutral-900 mb-3 text-sm uppercase tracking-wider">Análise de Velocidade</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-neutral-600">Velocidade detetada:</span><span className="font-semibold text-neutral-900">{fmtNum(speed)} km/h</span></div>
              <div className="flex justify-between"><span className="text-neutral-600">Velocidade máxima permitida:</span><span className="font-semibold text-neutral-900">{fmtNum(max)} km/h</span></div>
              <div className="flex justify-between border-t border-neutral-200 pt-2">
                <span className="font-semibold text-neutral-700">Excesso:</span>
                <span className="font-serif font-bold text-lg text-neutral-900">{severity.excess == null ? '—' : `${severity.excess > 0 ? '+' : ''}${fmtNum(severity.excess)} km/h`}</span>
              </div>
            </div>
            <p className="text-[11px] text-neutral-400 mt-3">Baixa: mais de 10 km/h · Média: mais de 20 km/h · Crítica: mais de 30 km/h acima do máximo.</p>
          </div>

          {/* Record details */}
          <div className="bg-white rounded p-4 border border-neutral-200">
            <h3 className="font-serif font-bold text-neutral-900 mb-4 text-sm uppercase tracking-wider">Dados do Registo</h3>
            <div className="grid grid-cols-2 gap-4">
              <Field label="ID_INFRACAO" value={String(registo.ID_INFRACAO ?? '—')} mono />
              <Field label="Camera_ID" value={String(registo.Camera_ID ?? '—')} mono />
              <Field label="Data" value={when.date} />
              <Field label="Hora" value={when.time} />
              <Field label="Matrícula" value={registo.MATRICULA || '—'} mono />
              <Field label="Índice de confiança" value={fmtNum(toNum(registo.INDICE_CONF), 4)} />
              <Field label="Estado" value={registo.ESTADO === null ? '—' : registo.ESTADO ? 'Sim' : 'Não'} />
            </div>
          </div>

          {/* Plate readings */}
          {details && details.plates.length > 0 && (
            <div className="bg-neutral-50 rounded p-4 border border-neutral-200">
              <h3 className="font-serif font-bold text-neutral-900 mb-3 text-sm uppercase tracking-wider">Leituras de Matrícula</h3>
              <div className="space-y-2">
                {details.plates.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-sm">
                    <span className="font-mono font-semibold text-neutral-900">{p.plate || '—'}</span>
                    <span className="text-neutral-600">{fmtPercent(p.confidence)} · {p.reviewed ? 'Revista' : 'Por rever'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reviews */}
          {details && details.reviews.length > 0 && (
            <div className="bg-neutral-50 rounded p-4 border border-neutral-200">
              <h3 className="font-serif font-bold text-neutral-900 mb-3 text-sm uppercase tracking-wider">Revisões</h3>
              <div className="space-y-3">
                {details.reviews.map((r, i) => {
                  const d = parseRegisto(r.date);
                  return (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-neutral-900 capitalize">{r.status.toLowerCase()}</span>
                      <span className="text-neutral-600 text-right">
                        {r.reviewer ? `${r.reviewer}${r.role ? ` (${r.role})` : ''}` : 'Sem revisor atribuído'}
                        {d.ts && <span className="block text-xs text-neutral-500">{d.date} {d.time}</span>}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 rounded-b-lg">
          <button onClick={onClose} className="w-full px-6 py-3 bg-neutral-900 text-white rounded font-medium hover:bg-neutral-700 transition-colors">
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}