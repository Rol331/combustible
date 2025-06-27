import { z } from 'zod';

export const tipoDocumentoEmpleadoInputSchema = z.object({
  nombre: z.string().min(1, 'El nombre es requerido'),
  estado: z.boolean(),
});

export type TipoDocumentoEmpleadoInputSchema = z.infer<typeof tipoDocumentoEmpleadoInputSchema>;

export const tipoDocumentoEmpleadoErrorMessages = {
  invalidInput: 'Los datos del tipo de documento de empleado no son válidos',
  unknownError: 'Ha ocurrido un error desconocido',
}; 