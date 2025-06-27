import { z } from "zod";

export const reportePredictivoInputSchema = z.object({
  usuario_id: z.string(),
  estado: z.string(),
  horometro: z.number(),
  fecha: z.string(),
  reporte_tipo_id: z.string(),
  maquinaria_id: z.string(),
  descripcion: z.string(),
  importancia: z.string(),
});

export type ReportePredictivoInputSchema = z.infer<typeof reportePredictivoInputSchema>;

export interface ReportePredictivoCompletoInput extends ReportePredictivoInputSchema {
  empleado_id: string;
  checklist: Record<string, Record<string, {
    valor: 'bueno' | 'regular' | 'malo' | null | number;
    observacion: string;
    roles?: string[];
  }>>;
  archivos: Array<{
    id?: string;
    tipo: 'imagen' | 'documento';
    file: {
      filename: string;
      mimetype: string;
      encoding: string;
      data: string;
    };
  }>;
} 