import { z } from 'zod';

const idSchema = z.string().min(1, 'Este campo es requerido');

export const reportePredictivoInputSchema = z.object({
  maquinaria_id: idSchema,
  empleado_id: idSchema,
  usuario_id: idSchema,
  estado: z.enum(['pendiente', 'proceso', 'completado']).default('pendiente'),
  reporte_tipo_id: z.string().refine((val) => val !== "", {
    message: "El tipo de reporte es requerido"
  }),
  descripcion: z.string().min(1, 'La descripción es requerida'),
  horometro: z.number().min(0, 'El horómetro debe ser mayor o igual a 0'),
  fecha: z.string().min(1, 'La fecha es requerida').refine((val) => {
    const date = new Date(val);
    return !isNaN(date.getTime());
  }, 'La fecha debe ser válida'),
  importancia: z.string().min(1, 'La importancia es requerida'),
  codigo_ot: z.string().optional(),
});

export type ReportePredictivoInputSchema = z.infer<typeof reportePredictivoInputSchema>; 