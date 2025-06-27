import { z } from 'zod';

export const rolUsuarioInputSchema = z.object({
  usuario_id: z.string().min(1, 'El usuario es requerido'),
  rol_id: z.string().min(1, 'El rol es requerido'),
});

export type RolUsuarioInputSchema = z.infer<typeof rolUsuarioInputSchema>;

export const rolUsuarioErrorMessages = {
  invalidInput: 'Los datos del rol de usuario no son válidos',
  unknownError: 'Ha ocurrido un error desconocido',
}; 