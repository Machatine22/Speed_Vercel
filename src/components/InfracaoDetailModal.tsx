import { useEffect, useState } from 'react';
import { X, AlertCircle, CheckCircle } from 'lucide-react';
import { getInfractionDetails } from '../lib/db';
import type { Infraction, InfractionDetails } from '../lib/supabase';
import { fmtNum, fmtPercent, getSeverity, parseRegisto, severityLabel, shortId } from '../lib/format';

interface InfracaoDetailModalProps {
  infraction: Infraction | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function InfracaoDetailModal({ infraction, isOpen, onClose }: InfracaoDetailModalProps) {
  const [details, setDetails] = useState<InfractionDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);

  const infractionId = infraction?.id;

  useEffect(() => {
    if (infractionId) {
      setVerified(localStorage.getItem(`img_verified_${infractionId}`) === '1');
    } else {
      setVerified(false);
    }
  }, [infractionId]);

  const toggleVerified = () => {
    setVerified((v) => {
      const next = !v;
      if (infractionId) localStorage.setItem(`img_verified_${infractionId}`, next ? '1' : '0');
      return next;
    });
  };

  useEffect(() => {
    if (!isOpen || !infractionId) return;
    let cancelled = false;
    setDetails(null);
    setDetailsError(null);
    setLoadingDetails(true);

    getInfractionDetails(infractionId)
      .then((d) => !cancelled && setDetails(d))
      .catch((err) => {
        console.error('Failed to load infraction details:', err);
        if (!cancelled) setDetailsError('Não foi possível carregar imagens e revisões.');
      })
      .finally(() => !cancelled && setLoadingDetails(false));

    return () => {
      cancelled = true;
    };
  }, [isOpen, infractionId]);

  if (!isOpen || !infraction) return null;

  const severity = severityLabel(getSeverity(infraction.speed, infraction.speedLimit));
  const when = parseRegisto(infraction.registeredAt);
  const excess =
    infraction.speed != null && infraction.speedLimit != null ? infraction.speed - infraction.speedLimit : null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-neutral-900/60 p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white px-6 py-5 flex items-center justify-between border-b border-neutral-200 z-10">
          <div className="flex items-center gap-3">
            <AlertCircle size={22} className="text-neutral-500" />
            <div>
              <h2 className="text-xl font-serif font-bold text-neutral-900">Detalhes da Infração</h2>
              <p className="text-neutral-500 text-xs mt-0.5 font-mono">ID: {shortId(infraction.id)}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-neutral-100 rounded transition-colors">
            <X size={22} className="text-neutral-500" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-6 space-y-6">
          {/* Vehicle Images with verification */}
          {loadingDetails && <p className="text-sm text-neutral-500">A carregar imagens…</p>}
          {detailsError && <p className="text-sm text-neutral-700">{detailsError}</p>}
          {details && details.images.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-serif font-bold text-neutral-900 text-sm uppercase tracking-wider">Imagens da Infração</h3>
                  <button
                  onClick={toggleVerified}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                    verified
                      ? 'bg-green-50 border-green-300 text-green-700 hover:bg-green-100'
                      : 'bg-white border-neutral-300 text-neutral-600 hover:border-neutral-500'
                  }`}
                  title="Marcar a imagem como verificada"
                >
                  <CheckCircle size={14} className={verified ? 'text-green-700' : 'text-neutral-400'} />
                  {verified ? 'Imagem Verificada' : 'Verificar Imagem'}
                </button>
              </div>
              {details.images.map((url) => (
                <div key={url} className="relative rounded overflow-hidden border border-neutral-200">
                  <img src={url} alt="Veículo infrator" className={`w-full h-64 object-cover ${verified ? '' : 'grayscale'}`} />
                  {verified && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 bg-green-600 text-white rounded-full text-xs font-medium shadow">
                      <CheckCircle size={12} />
                      Verificada
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
          {details && details.images.length === 0 && (
            <div className="space-y-3">
              <h3 className="font-serif font-bold text-neutral-900 text-sm uppercase tracking-wider">Imagens da Infração</h3>
              <p className="text-sm text-neutral-500">Sem imagens associadas a esta infração.</p>
              <button
                onClick={() => setVerified((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                  verified
                    ? 'bg-green-50 border-green-300 text-green-700 hover:bg-green-100'
                    : 'bg-white border-neutral-300 text-neutral-600 hover:border-neutral-500'
                }`}
              >
                <CheckCircle size={14} className={verified ? 'text-green-700' : 'text-neutral-400'} />
                {verified ? 'Imagem Verificada' : 'Verificar Imagem'}
              </button>
            </div>
          )}

          {/* Estado and Severity */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded p-4 bg-neutral-50 border border-neutral-200">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Estado</p>
              <p className="text-lg font-serif font-bold mt-1">
                {infraction.processed ? <span className="text-green-700">Processada</span> : <span className="text-blue-700">Pendente</span>}
              </p>
            </div>
            <div
              className={`rounded p-4 ${
                severity === 'Crítica'
                  ? 'bg-red-50 border border-red-200'
                  : severity === 'Aviso'
                    ? 'bg-blue-50 border border-blue-200'
                    : 'bg-green-50 border border-green-200'
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Gravidade</p>
              <p
                className={`text-lg font-serif font-bold mt-1 ${
                  severity === 'Crítica'
                    ? 'text-red-700'
                    : severity === 'Aviso'
                      ? 'text-blue-700'
                      : 'text-green-700'
                }`}
              >
                {severity}
              </p>
            </div>
          </div>

          {/* Vehicle Information */}
          <div className="bg-neutral-50 rounded p-4 border border-neutral-200">
            <h3 className="font-serif font-bold text-neutral-900 mb-4 text-sm uppercase tracking-wider">Dados do Veículo</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-neutral-500 uppercase font-semibold tracking-wider">Matrícula</p>
                <p className="text-xl font-bold text-neutral-900 font-mono mt-1">{infraction.plate || '—'}</p>
                <p className="text-xs text-neutral-500 mt-1">Confiança: {fmtPercent(infraction.confidence)}</p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 uppercase font-semibold tracking-wider">Velocidade</p>
                <p className="text-xl font-bold text-neutral-900 mt-1">
                  {fmtNum(infraction.speed)} km/h
                  <span className="text-sm text-neutral-500 ml-2">(Limite: {fmtNum(infraction.speedLimit)})</span>
                </p>
              </div>
            </div>
            {infraction.autoNumber && (
              <div className="mt-4">
                <p className="text-xs text-neutral-500 uppercase font-semibold tracking-wider">Nº do Auto</p>
                <p className="text-sm font-mono text-neutral-900 mt-1">{infraction.autoNumber}</p>
              </div>
            )}
          </div>

          {/* Plate readings */}
          {details && details.plates.length > 0 && (
            <div className="bg-neutral-50 rounded p-4 border border-neutral-200">
              <h3 className="font-serif font-bold text-neutral-900 mb-3 text-sm uppercase tracking-wider">Leituras de Matrícula</h3>
              <div className="space-y-2">
                {details.plates.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-sm">
                    <span className="font-mono font-semibold text-neutral-900">{p.plate || '—'}</span>
                    <span className="text-neutral-600">
                      {fmtPercent(p.confidence)} · {p.reviewed ? 'Revista' : 'Por rever'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reviews */}
          {details && details.reviews.length > 0 && (
            <div className="bg-neutral-50 rounded p-4 border border-neutral-200">
              <h3 className="font-serif font-bold text-neutral-900 mb-3 text-sm uppercase tracking-wider">Revisão</h3>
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

          {/* Location and Date/Time */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded p-4 border border-neutral-200">
              <p className="text-xs text-neutral-500 uppercase font-semibold tracking-wider">Localização</p>
              <p className="text-neutral-900 font-medium mt-2 text-sm">{infraction.location || '—'}</p>
              <p className="text-xs text-neutral-500 mt-1">{infraction.cameraName}</p>
            </div>
            <div className="bg-white rounded p-4 border border-neutral-200">
              <p className="text-xs text-neutral-500 uppercase font-semibold tracking-wider">Data</p>
              <p className="text-neutral-900 font-medium mt-2 text-sm">{when.date}</p>
            </div>
            <div className="bg-white rounded p-4 border border-neutral-200">
              <p className="text-xs text-neutral-500 uppercase font-semibold tracking-wider">Hora</p>
              <p className="text-neutral-900 font-medium mt-2 text-sm">{when.time}</p>
            </div>
          </div>

          {/* Speed Excess Details */}
          <div className="bg-neutral-50 rounded p-4 border border-neutral-200">
            <h4 className="font-serif font-bold text-neutral-900 mb-3">Análise de Excesso de Velocidade</h4>
            <div className="space-y-2">
              <div className="flex justify-between items-center text-sm">
                <span className="text-neutral-600">Velocidade Detetada:</span>
                <span className="font-semibold text-neutral-900">{fmtNum(infraction.speed)} km/h</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-neutral-600">Velocidade Máxima Permitida:</span>
                <span className="font-semibold text-neutral-900">{fmtNum(infraction.speedLimit)} km/h</span>
              </div>
              <div className="border-t border-neutral-200 pt-2 mt-2 flex justify-between items-center">
                <span className="font-semibold text-neutral-700 text-sm">Excesso:</span>
                <span className="font-serif font-bold text-lg text-neutral-900">
                  {excess == null ? '—' : `${excess > 0 ? '+' : ''}${fmtNum(excess)} km/h`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 rounded-b-lg">
          <button
            onClick={onClose}
            className="w-full px-6 py-3 bg-neutral-900 text-white rounded font-medium hover:bg-neutral-700 transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
