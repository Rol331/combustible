import { Combustible } from "@/types/combustible.types";
import { Usuario } from "@/types/usuario.types";

export interface Almacenaje {
  id?: string;
  codigo?: number;
  user_id: string;
  reportante_id: string;
  responsable_id: string;
  personal_id: string;
  obra_id: string;
  combustible_id: string;
  tanqueo_id: string;
  almacenajes: string[];
  cantidad_galones: number;
  foto_almacenaje: {
    filename: string;
    data: string; // Base64 data
  };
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
  notas_incidentes?: string;
  imagenes_incidentes: {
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
}

export interface AlmacenajeData {
  id: string;
  codigo: number;
  fecha_inicio: string;
  fecha_fin: string;
  reportante: Usuario;
  combustible: Combustible;
  cantidad_galones: number;
  notas: string;
  almacenajes: string[];
  estado: string;
  data: Almacenaje;
}
