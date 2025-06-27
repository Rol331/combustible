import { z } from 'zod';

export const maquinariaInputSchema = z.object({
  codigo: z.string().min(1, 'El código es requerido'),
  serie: z.string().min(1, 'La serie es requerida'),
  nombre: z.string().min(1, 'El nombre es requerido'),
  descripcion: z.string().optional(),
  tipo_id: z.string().min(1, 'El tipo es requerido'),
  tipo_combustible_id: z.string().min(1, 'El tipo de combustible es requerido'),
  modelo: z.string().min(1, 'El modelo es requerido'),
  year: z.coerce.number().min(1900, 'El año debe ser mayor a 1900'),
  year_compra: z.coerce.number().min(1900, 'El año de compra debe ser mayor a 1900'),
  obra_id: z.string().min(1, 'La obra es requerida'),
  placa: z.string().min(1, 'La placa es requerida'),
  estado: z.boolean().default(true),
});

export type MaquinariaInputSchema = z.infer<typeof maquinariaInputSchema>;

export const maquinariaErrorMessages = {
  invalidInput: 'Los datos de la maquinaria no son válidos',
  unknownError: 'Ha ocurrido un error desconocido',
}; 