import { z } from "zod";

export interface IngresoCombustibleInput {
  id?: string;
  user_id: string;
  reportante_id: string;
  combustible_id: string;
  tanqueo_id: string;
  cantidad_galones: number;
  tipo_guia_remision: string;
  fecha_creacion?: string;
  guia_remision:
    | string
    | {
        filename: string;
        data: string; // Base64 data
      };
  notas: string;
  ordenes_compra: string[];
  documentos: {
    id?: string;
    url?: string;
    tipo?: "imagen" | "documento";
    file?: {
      filename: string;
      mimetype: string;
      encoding: string;
      data: string; // Base64 data
      createReadStream?: () => NodeJS.ReadableStream;
    } | null;
  }[];
  imagenes: {
    id?: string;
    url?: string;
    tipo?: "imagen" | "documento";
    file?: {
      filename: string;
      mimetype: string;
      encoding: string;
      data: string; // Base64 data
      createReadStream?: () => NodeJS.ReadableStream;
    } | null;
  }[];
  ids_OC?: string[];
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
