// Interfaces base

export interface SalidaCombustibleInput {
  id?: string;
  codigo?: number;
  user_id: string;
  reportante_id: string;
  combustible_id: string;
  cantidad_galones: number;
  notas?: string;
  imagenes: {
    id?: string;
    url?: string;
    tipo?: "imagen" | "documento";
    file?: {
      filename: string;
      mimetype: string;
      encoding: string;
      data: string; // Base64 data
    } | null;
  }[];
  horometro?: number;
  foto_equipo?:
    | string
    | {
        filename: string;
        data: string; // Base64 data
      };
  responsable_id: string;
  personal_id: string;
  tanqueo_id: string;
  imagenes_sustento: {
    id?: string;
    url?: string;
    tipo?: "imagen" | "documento";
    file?: {
      filename: string;
      mimetype: string;
      encoding: string;
      data: string; // Base64 data
    } | null;
  }[];
  obra_id: string;
  maquinaria_id?: string;
  recurso_activo_fijo_id?: string;
  nombre_equipo_nuevo?: string;
  equipo_id?: string;
  tipo_equipo: string;
  fecha_inicio?: string;
  fecha_fin?: string;
}
