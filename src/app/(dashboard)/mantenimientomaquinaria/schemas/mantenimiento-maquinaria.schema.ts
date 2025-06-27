import { z } from 'zod';

export const mantenimientoMaquinariaInputSchema = z.object({
  maquinaria_id: z.string().min(1, 'La maquinaria es requerida'),
  empleado_id: z.string().min(1, 'El empleado es requerido'),
  usuario_id: z.string().min(1, 'El usuario es requerido'),
  fecha: z.string().min(1, 'La fecha es requerida'),
  estado: z.enum(['pendiente', 'proceso', 'completado', 'ot_generada']),
  tipo: z.enum(['correctivo', 'preventivo']).default('preventivo')
});

export type MantenimientoMaquinariaInputSchema = z.infer<typeof mantenimientoMaquinariaInputSchema>;

export const mantenimientoMaquinariaErrorMessages = {
  invalidInput: 'Los datos del mantenimiento de maquinaria no son válidos',
  unknownError: 'Ha ocurrido un error desconocido',
}; 