export interface Maquinaria {
  id: string;
  codigo: string;
  nombre: string;
  tipo_id: {
    id: string;
    nombre: string;
  };
  tipo_combustible_id: {
    id: string;
    nombre: string;
  };
  obra_id: {
    id: string;
    nombre: string;
  };
}

export interface Empleado {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
}

export interface Usuario {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
}

export interface MantenimientoMaquinaria {
  maquinaria_id: Maquinaria;
  empleado_id: Empleado;
  usuario_id: Usuario;
  fecha: string;
  estado: string;
  tipo: string;
}

export interface ProgramacionMantenimiento {
  id: string;
  mantenimiento_maquinaria_id: MantenimientoMaquinaria;
  orden: number;
  descripcion: string;
  descripcion_planificacion: string;
  intervalo: number;
  horometro_ultimo: number;
  horometro_limite: number;
  fecha: string;
  estado: string;
  recursos: {
    recurso_id: string;
    cantidad: number;
  }[];
}

export interface ProgramacionMantenimientoInput {
  mantenimiento_maquinaria_id: string;
  orden: number;
  descripcion: string;
  descripcion_planificacion: string;
  intervalo: number;
  horometro_ultimo: number;
  horometro_limite: number;
  fecha: string;
  estado: string;
}

export interface PaginatedResponse {
  items: ProgramacionMantenimiento[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProgramacionMantenimientoFilter {
  estado?: string;
  fecha_desde?: Date;
  fecha_hasta?: Date;
  mantenimiento_maquinaria_id?: string;
}

export interface SearchParams {
  searchTerm?: string;
  filter?: ProgramacionMantenimientoFilter;
  page?: number;
  limit?: number;
}
