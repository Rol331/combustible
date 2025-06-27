export interface OrdenTrabajo {
  id: string;
  evento_id: string;
  numero: string;
  tipo_mantenimiento: 'correctivo' | 'preventivo' | 'predictivo';
  usuario_id: {
      id: string;
      nombres: string;
      apellidos: string;
  };
  fecha_programacion: Date;
  fecha_inicio: Date;
  fecha_compra: Date;
  fecha_fin: Date;
  estado: 'pendiente' | 'proceso' | 'ot_generada' | 'completado';
  requerimiento_id: string;
  horometro: number;
  ubicacion: string;
  descripcion: string;
  observacion_final?: string;
  obra_id?: string;
  empresa_id?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface VOrdenTrabajoInput {
    id?: string;
    evento_id: string;
    numero: string;
    tipo_mantenimiento: 'correctivo' | 'preventivo' | 'predictivo';
    usuario_id: string;
    fecha_programacion: string;
    fecha_inicio?: string;
    fecha_compra?: string;
    fecha_fin?: string;
    estado: 'pendiente' | 'proceso' | 'ot_generada' | 'completado';
    requerimiento_id: string;
    horometro?: number;
    ubicacion?: string;
    descripcion?: string;
    observacion_final?: string;
    obra_id?: string;
    empresa_id?: string;
  }
  
  export interface VOrdenTrabajoPersonalInput {
    personal_id: string;
    orden_trabajo_id: string;
  }
  
  export interface VOrdenTrabajoActividadInput {
    id?: string;
    orden_trabajo_id?: string;
    personal_id?: string;
    descripcion?: string;
    fecha_plan?: string;
    fecha_inicio?: string;
    hora_inicio?: string;
    fecha_fin?: string;
    hora_fin?: string;
    estado: 'pendiente' | 'proceso' | 'completado';
  }
  
  export interface VReporteRecursoInput {
    id?: string;
    reporte_id?: string;
    orden_trabajo_id?: string;
    recurso_id? : string;
    cantidad?: number;
    tipo?: 'consumo' | 'prestamo';
    cantidad_recepcion?: number;
    cantidad_devolucion?: number;
    estado?: 'pendiente' | 'proceso' | 'aprobado';
  }
  
  export interface OrdenTrabajoCompletoInput {
    ordenTrabajo: VOrdenTrabajoInput;
    personal: VOrdenTrabajoPersonalInput[];
    actividades: VOrdenTrabajoActividadInput[];
    recursos?: VReporteRecursoInput[];
  }
  
  export interface VOrdenTrabajoResponse {
    id: string;
    numero: string;
    tipo_mantenimiento: string;
    estado: string;
    fecha_programacion: string;
    fecha_inicio?: string;
    fecha_compra?: string;
    fecha_fin?: string;
    usuario_id: string;
    evento_id: string;
    ubicacion?: string;
    descripcion?: string;
    createdAt: string;
    updatedAt: string;
  }

export interface UsuarioOrdenTrabajo {
  id: string;
  nombres: string;
  apellidos: string;
  dni: string;
}

export interface OrdenTrabajoArchivo {
  id: string;
  orden_trabajo_id: string;
  tipo: 'imagen' | 'documento';
  url?: string;
  file?: Promise<{
    filename: string;
    mimetype: string;
    encoding: string;
    createReadStream: () => NodeJS.ReadableStream;
  }>;
}

export interface OrdenTrabajoCompleta {
  ordenTrabajo: {
    id: string;
    evento_id: string;
    numero: string;
    tipo_mantenimiento: 'correctivo' | 'preventivo' | 'predictivo';
    usuario_id: UsuarioOrdenTrabajo;
    fecha_programacion: string;
    fecha_inicio?: string;
    fecha_compra?: string;
    fecha_fin?: string;
    estado: 'pendiente' | 'proceso' | 'ot_generada' | 'completado';
    requerimiento_id: string;
    horometro?: number;
    ubicacion?: string;
    descripcion?: string;
    observacion_final?: string;
    obra_id?: string;
    empresa_id?: string;
    createdAt: string;
    updatedAt: string;
  };
  personal: {
    id: string;
    personal_id: string;
    orden_trabajo_id: string;
  }[];
  actividades: {
    id: string;
    orden_trabajo_id: string;
    personal_id: string;
    descripcion: string;
    fecha_plan?: string;
    fecha_inicio?: string;
    hora_inicio?: string;
    fecha_fin?: string;
    hora_fin?: string;
    estado: 'pendiente' | 'proceso' | 'completado';
  }[];
  recursos: {
    id: string;
    reporte_id: string;
    orden_trabajo_id: string;
    recurso_id: string;
    cantidad: number;
    tipo: 'consumo' | 'prestamo';
    cantidad_recepcion?: number;
    cantidad_devolucion?: number;
    estado: 'pendiente' | 'proceso' | 'aprobado';
  }[];
  evento: {
    id: string;
    codigo?: string;
    maquinaria_id: string;
    empleado_id: string;
    usuario_id: string;
    estado: string;
    reporte_tipo_id: string;
    descripcion: string;
    horometro: number;
    fecha: string;
    importancia: string;
  };
  archivos?: OrdenTrabajoArchivo[];
  informe?: {
    id: string;
    codigo: string;
    maquinaria_id: string;
    usuario_id: string;
    descripcion: string;
    estado: string;
    informe_actividad: {
      id: string;
      descripcion: string;
    }[];
    informe_archivo: {
      id: string;
      url: string;
      tipo: string;
    }[];
  }[];
}

export interface OrdenTrabajoFinalizacionInput {
  id: string;
  observacion_final: string;
  estado: 'completado';
  recursos: {
    id: string;
    cantidad_recepcion: number;
    cantidad_devolucion: number;
  }[];
  archivos: OrdenTrabajoArchivo[];
}

export interface OrdenTrabajoSearchParams {
  page?: number;
  limit?: number;
  search?: string;
  estado?: string;
  fecha_inicio?: Date;
  fecha_fin?: Date;
  tipo_mantenimiento?: string;
}

export interface OrdenTrabajoPaginatedResponse {
  items: OrdenTrabajoCompleta[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}