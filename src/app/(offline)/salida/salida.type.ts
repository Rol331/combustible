import { Upload } from "lucide-react";
import { z } from "zod";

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

// ---------Schema para el reporte ---------
const idSchema = z.union([
  z.string(),
  z.object({
    id: z.string(),
  }),
]);

export const reporteMaquinariaInputSchema = z.object({
  maquinaria_id: idSchema,
  empleado_id: idSchema,
  usuario_id: idSchema,
  estado: z.enum(["pendiente", "proceso", "completado"]).default("pendiente"),
  reporte_tipo_id: idSchema,
  descripcion: z.string().min(1, "La descripción es requerida"),
  horometro: z.number().min(0, "El horómetro debe ser mayor o igual a 0"),
  fecha: z.string(),
  importancia: z.string().min(1, "La importancia es requerida"),
  codigo_ot: z.string().optional(),
});

export type ReporteMaquinariaInputSchema = z.infer<
  typeof reporteMaquinariaInputSchema
>;
