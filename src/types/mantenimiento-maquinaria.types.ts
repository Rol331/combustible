import { Maquinaria } from "./maquinaria.types";

export interface MantenimientoMaquinaria {
  id: string;
  maquinaria_id: Maquinaria;
  empleado_id: Persona;
  usuario_id: Persona;
  fecha: Date;
  estado: 'pendiente' | 'proceso' | 'completado' | 'ot_generada';
  tipo: 'correctivo' | 'preventivo';
  programaciones?: ProgramacionMantenimiento[];
}

export interface VMantenimientoMaquinariaInput {
  maquinaria_id?: string;
  empleado_id?: string;
  usuario_id?: string;
  fecha?: Date;
  estado?: 'pendiente' | 'proceso' | 'completado' | 'ot_generada';
  tipo?: 'correctivo' | 'preventivo';
  programaciones?: VProgramacionMantenimientoInput[];
}

export interface Persona {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
}

//Interfaces para la tabla programacion_mantenimiento
export interface ProgramacionMantenimiento {
  id?: string;
  orden: number;
  maquinaria_id?: string;
  usuario_id?: string;
  descripcion?: string;
  intervalo?: number;
  horometro_ultimo?: number;
  horometro_limite?: number;
  fecha?: Date;
  fecha_planificacion?: Date;
  estado?: 'pendiente' | 'proceso' | 'completado' | 'ot_generada';
  recursos?: {
    id?: string;
    recurso_id: string;
    cantidad: number;
  }[];
}

export interface VProgramacionMantenimientoInput {
  orden?: number;
  maquinaria_id?: string;
  usuario_id?: string;
  descripcion?: string;
  intervalo?: number;
  horometro_ultimo?: number;
  horometro_limite?: number;
  fecha?: Date;
  fecha_planificacion?: Date;
  estado?: 'pendiente' | 'proceso' | 'completado' | 'ot_generada';
  recursos?: {
    id?: string;
    recurso_id: string;
    cantidad: number;
  }[];
}

//Interfaces para la tabla programacion_mantenimiento_recursos
export interface ProgramacionMRecurso {
  recurso_id: string;
  cantidad: number;
}

export interface VProgramacionMRecursoInput {
  recurso_id?: string;
  cantidad?: number;
}

//Interfaces para la tabla planificacion_mantenimiento
export interface PlanificacionMantenimiento {
  programacion_id: string;
  maquinaria_id: string;
  empleado_id: string;
  usuario_id: string;
  descripcion: string;
  horometro: number;
  fecha: Date;
  estado: 'pendiente' | 'proceso' | 'completado' | 'ot_generada';
}

export interface VPlanificacionMantenimientoInput {
  programacion_id?: string;
  maquinaria_id?: string;
  empleado_id?: string;
  usuario_id?: string;
  descripcion?: string;
  horometro?: number;
  fecha?: Date;
  estado?: 'pendiente' | 'proceso' | 'completado' | 'ot_generada';
  recursos?: {
    id?: string;
    planificacion_id?: string;
    recurso_id: string;
    cantidad: number;
    requerimiento_id: string;
  }[];
}

//Interfaces para la tabla planificacion_mantenimiento_recursos

export interface PlanificacionMRecurso {
  planificacion_id: string;
  recurso_id: string;
  cantidad: number;
  requerimiento_id?: string;
}

export interface PlanificacionRecursoInput {
  planificacion_id?: string;
  recurso_id?: string;
  cantidad?: number;
  requerimiento_id?: string;
}


// types/requerimiento.ts
export interface RecursoInput {
  recurso_id: string;
  cantidad: number;
  tipo_solicitud: string;
  presupuestado: string;
}

export interface RequerimientoResponse {
  id: string;
  usuario_id: string;
  usuario: string;
  presupuesto_id: string;
  fecha_solicitud: string;
  fecha_final: string;
  estado_atencion: string;
  sustento: string;
  obra_id: string;
  empresa_id: string;
  codigo: string;
}