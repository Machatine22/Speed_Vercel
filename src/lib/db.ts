import type { Camera, Infraction, InfractionDetails, RegistoInfracao } from './supabase';
import { getSeverity, parseRegisto } from './format';

export type NewCamera = Omit<Camera, 'id'>;

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!response.ok) {
    let message = `API request failed (${response.status})`;
    try {
      const body = await response.json();
      if (typeof body.detail === 'string') message = body.detail;
    } catch { /* use the HTTP status message */ }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export async function getCameras(): Promise<Camera[]> {
  return api<Camera[]>('/cameras');
}

export async function addCamera(camera: NewCamera): Promise<Camera> {
  return api<Camera>('/cameras', { method: 'POST', body: JSON.stringify(camera) });
}

export async function getInfractions(opts: { limit?: number; cameraId?: string } = {}): Promise<Infraction[]> {
  const params = new URLSearchParams();
  if (opts.limit != null) params.set('limit', String(opts.limit));
  if (opts.cameraId) params.set('cameraId', opts.cameraId);
  const query = params.toString();
  return api<Infraction[]>(`/infractions${query ? `?${query}` : ''}`);
}

export async function getRegistos(opts: { limit?: number; cameraId?: string } = {}): Promise<RegistoInfracao[]> {
  const params = new URLSearchParams();
  if (opts.limit != null) params.set('limit', String(opts.limit));
  if (opts.cameraId) params.set('cameraId', opts.cameraId);
  const query = params.toString();
  return api<RegistoInfracao[]>(`/registros${query ? `?${query}` : ''}`);
}

export async function getInfractionDetails(infractionId: string): Promise<InfractionDetails> {
  return api<InfractionDetails>(`/infractions/${encodeURIComponent(infractionId)}/details`);
}

export async function getPendingReviewCount(): Promise<number> {
  return api<number>('/reviews/pending-count');
}

export interface Statistics {
  infractionCount: number;
  criticalViolations: number;
  warningViolations: number;
  maxSpeed: number;
  avgSpeed: number;
  cameraCount: number;
  activeCameras: number;
  pendingReviews: number;
}

export async function getStatistics(): Promise<Statistics> {
  return api<Statistics>('/statistics');
}
