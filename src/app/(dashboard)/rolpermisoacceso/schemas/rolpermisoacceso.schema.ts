import { z } from 'zod';

export const rolPermisoAccesoSchema = z.object({
  acceso_id: z.string().min(1, 'El ID de acceso es requerido'),
  permiso_id: z.string().min(1, 'El ID de permiso es requerido'),
  rol_id: z.string().min(1, 'El ID de rol es requerido')
}); 