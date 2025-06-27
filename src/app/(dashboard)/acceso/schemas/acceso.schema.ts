import { z } from 'zod';

export const accesoSchema = z.object({
  id: z.string().min(1, 'El ID es requerido'),
  ruta: z.string().min(1, 'La ruta es requerida'),
  // grupo_id: z.string().min(1, 'El ID del grupo es requerido'),
  nombre: z.string().min(1, 'El nombre es requerido'),
  tipo: z.string().min(1, 'El tipo es requerido'),
  parent_id: z.string().nullable(),
  orden: z.number().int().min(0, 'El orden debe ser un número positivo'),
  icono: z.string(),
  estado: z.boolean()
});

export const accesoInputSchema = accesoSchema.omit({ id: true });

export type AccesoSchema = z.infer<typeof accesoSchema>;
export type AccesoInputSchema = z.infer<typeof accesoInputSchema>;

// Errores personalizados
export const accesoErrorMessages = {
  invalidInput: 'Los datos del acceso son inválidos',
  networkError: 'Error de conexión con el servidor',
  unknownError: 'Error desconocido'
} as const; 