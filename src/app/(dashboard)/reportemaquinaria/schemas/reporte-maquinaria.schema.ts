import { z } from 'zod';

const idSchema = z.union([
  z.string(),
  z.object({
    id: z.string()
  })
]);

export const reporteMaquinariaInputSchema = z.object({
  maquinaria_id: idSchema,
  empleado_id: idSchema,
  usuario_id: idSchema,
  estado: z.enum(['pendiente', 'proceso', 'completado']).default('pendiente'),
  reporte_tipo_id: idSchema,
  descripcion: z.string().min(1, 'La descripción es requerida'),
  horometro: z.number().min(0, 'El horómetro debe ser mayor o igual a 0'),
  fecha: z.string(),
  importancia: z.string().min(1, 'La importancia es requerida'),
  codigo_ot: z.string().optional(),
});

export type ReporteMaquinariaInputSchema = z.infer<typeof reporteMaquinariaInputSchema>; 