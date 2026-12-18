export type Severity = 'critica' | 'aviso' | 'leve';

/** Excess over the limit: more than 30 km/h = critical, more than 10 = warning. */
export function getSeverity(speed: number | null, limit: number | null): Severity | null {
  if (speed == null || limit == null) return null;
  const excess = speed - limit;
  if (excess > 30) return 'critica';
  if (excess > 10) return 'aviso';
  return 'leve';
}

export function severityLabel(s: Severity | null): string {
  if (s === 'critica') return 'Crítica';
  if (s === 'aviso') return 'Aviso';
  if (s === 'leve') return 'Leve';
  return '—';
}

/** 92.0999984741211 -> "92.1", 92 -> "92" */
export function fmtNum(n: number | null | undefined, digits = 1): string {
  if (n == null || Number.isNaN(n)) return '—';
  return String(Number(n.toFixed(digits)));
}

export function fmtPercent(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return '—';
  return `${Number((n * 100).toFixed(1))}%`;
}

export interface ParsedDate {
  date: string;
  time: string;
  ts: Date | null;
}

/**
 * DATA_REGISTRO can be a full timestamp ("2026-12-16T18:00:09+00:00")
 * or, if the column is still of type timetz, only a time ("18:00:09+00").
 */
export function parseRegisto(raw: string | null | undefined): ParsedDate {
  if (!raw) return { date: '—', time: '—', ts: null };

  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      return {
        date: d.toLocaleDateString('pt-PT'),
        time: d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
        ts: d,
      };
    }
  }

  const m = raw.match(/^(\d{2}:\d{2})/);
  return { date: '—', time: m ? m[1] : raw, ts: null };
}

export function shortId(id: string): string {
  return id.slice(0, 8).toUpperCase();
}
