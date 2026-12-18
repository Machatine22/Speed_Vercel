/* Frontend data types only. Supabase credentials and database access stay on the Python server. */
export interface Camera {
  id: string;
  name: string;
  location: string;
  speedLimit: number | null;
  active: boolean;
  latitude: number | null;
  longitude: number | null;
}

export interface Infraction {
  id: string;
  cameraId: string;
  cameraName: string;
  location: string;
  registeredAt: string | null;
  speed: number | null;
  speedLimit: number | null;
  plate: string;
  autoNumber: string | null;
  processed: boolean;
  confidence: number | null;
  review: string | null;
}

export interface InfractionDetails {
  images: string[];
  plates: { id: number; plate: string; confidence: number | null; reviewed: boolean }[];
  reviews: { status: string; reviewer: string | null; role: string | null; date: string | null }[];
}


/** Exact fields returned from the INFRACOES table for the Registos page. */
export interface RegistoInfracao {
  ID_INFRACAO: string;
  Camera_ID: string;
  DATA_REGISTRO: string | null;
  Velocidade: number | null;
  Velocidade_Max: number | null;
  MATRICULA: string | null;
  NUM_AUTO: string | null;
  ESTADO: boolean | null;
  INDICE_CONF: number | null;
}
