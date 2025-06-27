import { z } from 'zod';

export const ordenTrabajoInputSchema = z.object({
    evento_id: z.string().min(1, 'El evento es requerido'),
    numero: z.string().min(1, 'El número es requerido'),
    tipo_mantenimiento: z.enum(['correctivo', 'preventivo']),
    usuario_id: z.string().min(1, 'El usuario es requerido'),
    fecha_programacion: z.string().min(1, 'La fecha de programación es requerida'),
    fecha_inicio: z.string().min(1, 'La fecha de inicio es requerida'),
    fecha_compra: z.string().min(1, 'La fecha de compra es requerida'),
    fecha_fin: z.string().min(1, 'La fecha de fin es requerida'),
    estado: z.enum(['pendiente', 'en_proceso', 'completado']).default('pendiente'),
    requerimiento_id: z.string().min(1, 'El requerimiento es requerido'),
    horometro: z.number().min(0, 'El horómetro debe ser mayor o igual a 0'),
    ubicacion: z.string().min(1, 'La ubicación es requerida'),
    descripcion: z.string().min(1, 'La descripción es requerida'),
});

export const ordenTrabajoFinalizacionSchema = z.object({
    id: z.string().min(1, 'El ID de la orden de trabajo es requerido'),
    observacion_final: z.string().min(1, 'La observación final es requerida'),
    recursos: z.array(z.object({
        id: z.string().min(1, 'El ID del recurso es requerido'),
        cantidad_recepcion: z.number().min(0, 'La cantidad de recepción debe ser mayor o igual a 0'),
        cantidad_devolucion: z.number().min(0, 'La cantidad de devolución debe ser mayor o igual a 0')
    })),
    archivos: z.array(z.object({
        orden_trabajo_id: z.string().min(1, 'El ID de la orden de trabajo es requerido'),
        tipo: z.enum(['imagen', 'documento']),
        url: z.string().optional(),
        file: z.any().optional()
    }))
});

export type OrdenTrabajoInputSchema = z.infer<typeof ordenTrabajoInputSchema>;
export type OrdenTrabajoFinalizacionSchema = z.infer<typeof ordenTrabajoFinalizacionSchema>; 