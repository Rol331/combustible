import { z } from 'zod';

export const documentoInputSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido'),
  estado: z.boolean(),
});

export type DocumentoInputSchema = z.infer<typeof documentoInputSchema>;

export const documentoErrorMessages = {
  invalidInput: 'Los datos del documento no son válidos',
  unknownError: 'Ha ocurrido un error desconocido',
}; 